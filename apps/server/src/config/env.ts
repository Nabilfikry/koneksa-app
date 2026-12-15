import { z } from "zod";

/** Variabel yang dikosongkan di berkas .env (`NAMA=`) dianggap tidak diisi. */
const optionalText = z
  .string()
  .trim()
  .transform((v) => v || undefined)
  .optional();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1).default("postgres://postgres:postgres@localhost:5432/koneksa"),
  /** Diutamakan dari DATABASE_URL bila ada (pengujian). */
  TEST_DATABASE_URL: optionalText,
  DATABASE_URL_UNPOOLED: z.string().optional(),
  BETTER_AUTH_SECRET: z.string().min(32).default("koneksa-dev-secret-key-at-least-32-chars-long"),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:4000"),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  /** Origin web yang dibuka pengguna; dipakai untuk tautan di email verifikasi/reset. */
  APP_URL: z.string().url().default("http://localhost:3000"),
  /** `log` = email ditulis ke console + outbox dev; `smtp` = dikirim lewat SMTP_*. */
  MAIL_TRANSPORT: z.enum(["log", "smtp"]).default("log"),
  SMTP_HOST: z.string().trim().min(1).default("smtp.gmail.com"),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: optionalText,
  /** Untuk Gmail: App Password 16 huruf, bukan password akun. */
  SMTP_PASS: optionalText,
  /** Pengirim, mis. `KONEKSA <akun@gmail.com>`; default memakai SMTP_USER. */
  MAIL_FROM: optionalText,
  /** Diisi otomatis oleh Vercel; menandai lingkungan serverless. */
  VERCEL: optionalText,
  /** Procedure tRPC yang lebih lambat dari ini (ms) dicatat ke log. */
  TRPC_SLOW_MS: z.coerce.number().int().positive().default(300),
  /** Bucket gambar unggahan (S3-compatible). Kosong = gambar disimpan di PostgreSQL. */
  S3_BUCKET: optionalText,
  AWS_ENDPOINT_URL_S3: optionalText,
  AWS_REGION: z.string().default("ap-southeast-1"),
  AWS_ACCESS_KEY_ID: optionalText,
  AWS_SECRET_ACCESS_KEY: optionalText,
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
  if (parsed.MAIL_TRANSPORT === "smtp" && (!parsed.SMTP_USER || !parsed.SMTP_PASS)) {
    throw new Error("MAIL_TRANSPORT=smtp membutuhkan SMTP_USER dan SMTP_PASS.");
  }
  if (
    parsed.S3_BUCKET &&
    !(parsed.AWS_ENDPOINT_URL_S3 && parsed.AWS_ACCESS_KEY_ID && parsed.AWS_SECRET_ACCESS_KEY)
  ) {
    throw new Error(
      "S3_BUCKET membutuhkan AWS_ENDPOINT_URL_S3, AWS_ACCESS_KEY_ID, dan AWS_SECRET_ACCESS_KEY."
    );
  }
  return parsed;
}

export const env = loadEnv();
