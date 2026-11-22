import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { env } from "./config/env";
import { authPlugin } from "./plugins/auth";
import { healthModule } from "./modules/health";
import { pingModule } from "./modules/ping";

export const app = new Elysia()
  .use(
    cors({
      origin: [env.CORS_ORIGIN, "http://localhost:5173"],
      credentials: true,
      allowedHeaders: ["Content-Type", "Authorization", "Cookie"],
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    })
  )
  .onError(({ code, error, set }) => {
    if (code === "VALIDATION") {
      set.status = 422;
      return {
        message: "Validasi input gagal",
        errors: error.all,
      };
    }
    if (code === "NOT_FOUND") {
      set.status = 404;
      return {
        message: "Resource tidak ditemukan",
      };
    }
    console.error("Unhandled server error:", error);
    set.status = 500;
    return {
      message: "Terjadi kesalahan internal pada server",
    };
  })
  // Root health alias
  .get("/", () => ({
    name: "KONEKSA API",
    status: "running",
    docs: "/api/health",
  }))
  .use(authPlugin)
  .group("/api", (app) =>
    app
      .use(healthModule)
      .group("/v1", (v1) => v1.use(pingModule))
  );

if (process.env.NODE_ENV !== "test") {
  app.listen(env.PORT, () => {
    console.log(`🦊 KONEKSA API running at ${app.server?.hostname}:${app.server?.port}`);
  });
}

export type App = typeof app;
