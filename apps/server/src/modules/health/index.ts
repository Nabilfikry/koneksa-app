import { Elysia, t } from "elysia";
import { checkDbConnection } from "../../db";
import { env } from "../../config/env";

export const healthModule = new Elysia({ prefix: "/health" })
  .get(
    "/",
    async () => {
      const dbStatus = await checkDbConnection();
      return {
        status: "ok",
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
        version: "1.0.0",
        environment: env.NODE_ENV,
        database: {
          connected: dbStatus.connected,
          ...(dbStatus.error ? { error: dbStatus.error } : {}),
        },
      };
    },
    {
      response: t.Object({
        status: t.String(),
        uptime: t.Number(),
        timestamp: t.String(),
        version: t.String(),
        environment: t.String(),
        database: t.Object({
          connected: t.Boolean(),
          error: t.Optional(t.String()),
        }),
      }),
      detail: {
        summary: "Health Check",
        description: "Returns server status and database connectivity",
      },
    }
  );
