import "reflect-metadata";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createNestApp } from "./app.bootstrap.js";
import { env } from "./config/env.js";

type NodeRequestHandler = (req: IncomingMessage, res: ServerResponse) => void;

let handlerPromise: Promise<NodeRequestHandler> | null = null;

function getServerlessHandler(): Promise<NodeRequestHandler> {
  if (!handlerPromise) {
    handlerPromise = (async () => {
      const app = await createNestApp();
      await app.init();
      const fastify = app.getHttpAdapter().getInstance();
      await fastify.ready();
      return (req: IncomingMessage, res: ServerResponse) => {
        fastify.server.emit("request", req, res);
      };
    })().catch((err) => {
      handlerPromise = null;
      throw err;
    });
  }
  return handlerPromise;
}

/**
 * Handler serverless untuk Vercel Functions (`export default` wajib berupa fungsi/server).
 * Instance NestJS + Fastify diinisialisasi sekali per cold start lalu dipakai ulang.
 */
export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const handle = await getServerlessHandler();
  await new Promise<void>((resolve) => {
    res.once("finish", resolve);
    res.once("close", resolve);
    handle(req, res);
  });
}

if (!process.env.VERCEL && process.env.NODE_ENV !== "test") {
  createNestApp()
    .then((app) => app.listen(env.PORT, "0.0.0.0"))
    .then(() => {
      console.log(`KONEKSA NestJS + Fastify API running at http://localhost:${env.PORT}`);
    })
    .catch((err) => {
      console.error("Failed to start KONEKSA server:", err);
      process.exit(1);
    });
}
