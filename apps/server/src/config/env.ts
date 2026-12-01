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

const DEV_AUTH_SECRET = "koneksa-dev-secret-key-at-least-32-chars-long";

/**
 * Origin publik deployment Vercel (https://...), atau `undefined` di luar Vercel.
 * Production memakai domain produksi proyek; preview memakai URL branch/deployment,
 * sehingga login di preview deployment tidak ditolak pemeriksaan origin Better Auth.
 */
export function vercelOrigins(source: NodeJS.ProcessEnv = process.env): string[] {
  if (!source.VERCEL) return [];
  const hosts =
    source.VERCEL_ENV === "production"
      ? [source.VERCEL_PROJECT_PRODUCTION_URL, source.VERCEL_URL]
      : [source.VERCEL_BRANCH_URL, source.VERCEL_URL];
  return hosts.filter((h): h is string => !!h).map((h) => `https://${h}`);
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
  // Di Vercel (satu domain untuk web & API) URL publik diturunkan otomatis bila tidak diisi.
  const [origin] = vercelOrigins(source);
  const parsed = envSchema.parse({
    ...source,
    BETTER_AUTH_URL: source.BETTER_AUTH_URL || origin,
    APP_URL: source.APP_URL || origin,
    CORS_ORIGIN: source.CORS_ORIGIN || origin,
  });
  if (parsed.NODE_ENV === "production" && parsed.BETTER_AUTH_SECRET === DEV_AUTH_SECRET) {
    throw new Error("BETTER_AUTH_SECRET wajib diisi dengan nilai rahasia di produksi.");
  }
  return parsed;
}

export const env = loadEnv();
