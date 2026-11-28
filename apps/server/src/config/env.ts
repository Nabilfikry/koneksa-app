import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1).default("postgres://postgres:postgres@localhost:5432/koneksa"),
  DATABASE_URL_UNPOOLED: z.string().optional(),
  BETTER_AUTH_SECRET: z.string().min(32).default("koneksa-dev-secret-key-at-least-32-chars-long"),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:4000"),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  /** Origin web yang dibuka pengguna; dipakai untuk tautan di email verifikasi/reset. */
  APP_URL: z.string().url().default("http://localhost:3000"),
  /** `log` = email ditulis ke console + outbox dev (belum ada provider nyata). */
  MAIL_TRANSPORT: z.enum(["log"]).default("log"),
  AWS_ENDPOINT_URL_S3: z.string().optional(),
  AWS_REGION: z.string().default("ap-southeast-1"),
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
});

export type AppEnv = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
  return envSchema.parse(source);
}

export const env = loadEnv();
