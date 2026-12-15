import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { FastifyAdapter, type NestFastifyApplication } from "@nestjs/platform-fastify";
import { fastifyTRPCPlugin, type CreateFastifyContextOptions } from "@trpc/server/adapters/fastify";
import { fromNodeHeaders } from "better-auth/node";
import type { FastifyReply, FastifyRequest } from "fastify";
import { AppModule } from "./app.module.js";
import { AuthService } from "./modules/auth/index.js";
import { env, vercelOrigins } from "./config/env.js";
import { TrpcService } from "./trpc/trpc.service.js";

export interface BootstrapOptions {
  logger?: boolean;
}

export async function createNestApp(
  options: BootstrapOptions = {}
): Promise<NestFastifyApplication> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ bodyLimit: 2_500_000 }),
    {
      logger: (options.logger ?? env.NODE_ENV !== "test") ? ["error", "warn", "log"] : false,
    }
  );

  const allowedOrigins = Array.from(
    new Set([env.CORS_ORIGIN, "http://localhost:3000", "http://127.0.0.1:3000", ...vercelOrigins()])
  );

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization", "Cookie"],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  });

  const fastify = app.getHttpAdapter().getInstance();
  const authService = app.get(AuthService);
  const trpcService = app.get(TrpcService);

  // Mount Better Auth via Fetch API bridge on Fastify
  fastify.all("/api/auth/*", async (request: FastifyRequest, reply: FastifyReply) => {
    const host = request.headers.host ?? `localhost:${env.PORT}`;
    const url = new URL(request.url, `http://${host}`);
    const headers = fromNodeHeaders(request.headers);
    const hasBody = request.method !== "GET" && request.method !== "HEAD";
    const body =
      hasBody && request.body !== undefined
        ? typeof request.body === "string"
          ? request.body
          : JSON.stringify(request.body)
        : undefined;

    const webRequest = new Request(url.toString(), {
      method: request.method,
      headers,
      body,
    });

    const response = await authService.auth.handler(webRequest);
    reply.status(response.status);

    const setCookies = response.headers.getSetCookie?.() ?? [];
    if (setCookies.length > 0) {
      reply.header("set-cookie", setCookies);
    }

    response.headers.forEach((value, key) => {
      if (key.toLowerCase() !== "set-cookie") {
        reply.header(key, value);
      }
    });

    const payload = await response.text();
    return reply.send(payload);
  });

  // Mount tRPC router on Fastify
  await fastify.register(fastifyTRPCPlugin, {
    prefix: "/trpc",
    trpcOptions: {
      router: trpcService.appRouter,
      createContext: (opts: CreateFastifyContextOptions) => trpcService.createContext(opts),
    },
  });

  return app;
}
