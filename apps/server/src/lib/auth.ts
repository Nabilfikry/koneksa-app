import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "../db";
import { env } from "../config/env";
import * as schema from "../db/schema";

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, {
    provider: "pg",
    usePlural: true,
    schema: {
      users: schema.users,
      sessions: schema.sessions,
      accounts: schema.accounts,
      verifications: schema.verifications,
    },
  }),
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "umkm",
        input: false,
      },
      accountStatus: {
        type: "string",
        defaultValue: "enabled",
        input: false,
      },
      phone: {
        type: "string",
        required: false,
      },
      avatarPath: {
        type: "string",
        required: false,
      },
      mustChangePassword: {
        type: "boolean",
        defaultValue: false,
        input: false,
      },
      deletedAt: {
        type: "date",
        required: false,
        input: false,
      },
    },
  },
  emailAndPassword: {
    enabled: true,
  },
  trustedOrigins: [env.CORS_ORIGIN, "http://localhost:5173"],
});

export type Auth = typeof auth;
