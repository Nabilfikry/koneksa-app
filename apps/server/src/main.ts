import "reflect-metadata";
import { createNestApp } from "./app.bootstrap.js";
import { env } from "./config/env.js";

async function bootstrap() {
  const app = await createNestApp();
  await app.listen(env.PORT, "0.0.0.0");
  console.log(`KONEKSA NestJS + Fastify API running at http://localhost:${env.PORT}`);
}

bootstrap().catch((err) => {
  console.error("Failed to start KONEKSA server:", err);
  process.exit(1);
});
