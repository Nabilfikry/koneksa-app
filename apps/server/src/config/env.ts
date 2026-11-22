export const env = {
  PORT: Number(process.env.PORT || 3000),
  NODE_ENV: process.env.NODE_ENV || "development",
  DATABASE_URL:
    process.env.DATABASE_URL ||
    "postgres://postgres:postgres@localhost:5432/koneksa",
  DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED,
  BETTER_AUTH_SECRET:
    process.env.BETTER_AUTH_SECRET ||
    "koneksa-dev-secret-key-at-least-32-chars-long",
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  CORS_ORIGIN: process.env.CORS_ORIGIN || "http://localhost:5173",

  // Neon Object Storage (S3-compatible bucket)
  S3_ENDPOINT: process.env.AWS_ENDPOINT_URL_S3,
  S3_REGION: process.env.AWS_REGION || "ap-southeast-1",
  S3_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
  S3_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
};
