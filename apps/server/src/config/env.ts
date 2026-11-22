export const env = {
  PORT: Number(process.env.PORT || 3000),
  NODE_ENV: process.env.NODE_ENV || "development",
  DATABASE_URL:
    process.env.DATABASE_URL ||
    "postgres://postgres:postgres@localhost:5432/koneksa",
  BETTER_AUTH_SECRET:
    process.env.BETTER_AUTH_SECRET ||
    "koneksa-dev-secret-key-at-least-32-chars-long",
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  CORS_ORIGIN: process.env.CORS_ORIGIN || "http://localhost:5173",
};
