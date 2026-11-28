import { Inject, Injectable } from "@nestjs/common";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { env } from "../config/env.js";
import { DbService } from "../db/db.service.js";
import * as schema from "../db/schema/index.js";
import { PUBLIC_REGISTRATION_ROLES, type SessionUser } from "./roles.js";

function createBetterAuth(db: DbService["db"]) {
  const origins = Array.from(
    new Set([
      env.CORS_ORIGIN,
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      env.BETTER_AUTH_URL,
    ])
  );

  return betterAuth({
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
          input: true,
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
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const requestedRole = typeof user.role === "string" ? user.role : "umkm";
            // FR-01.1: public registration only permits 'umkm' or 'mitra'
            if (!(PUBLIC_REGISTRATION_ROLES as readonly string[]).includes(requestedRole)) {
              throw new APIError("BAD_REQUEST", {
                message: "Registrasi publik hanya diizinkan untuk peran UMKM atau Mitra Industri",
              });
            }
            return {
              data: {
                ...user,
                role: requestedRole,
                accountStatus: "enabled",
                mustChangePassword: false,
              },
            };
          },
        },
      },
    },
    emailAndPassword: {
      enabled: true,
    },
    trustedOrigins: origins,
  });
}

@Injectable()
export class AuthService {
  readonly auth: ReturnType<typeof createBetterAuth>;

  constructor(@Inject(DbService) private readonly dbService: DbService) {
    this.auth = createBetterAuth(this.dbService.db);
  }

  /**
   * Resolves and normalizes Better Auth session user from incoming HTTP headers.
   */
  async resolveSession(headers: Headers): Promise<{ user: SessionUser; sessionId: string } | null> {
    const result = await this.auth.api.getSession({ headers });
    if (!result) {
      return null;
    }

    const rawUser = result.user as typeof result.user & {
      role?: string;
      accountStatus?: string;
      mustChangePassword?: boolean;
      deletedAt?: Date | string | null;
    };

    const user: SessionUser = {
      id: rawUser.id,
      name: rawUser.name,
      email: rawUser.email,
      emailVerified: Boolean(rawUser.emailVerified),
      role: rawUser.role ?? "umkm",
      accountStatus: rawUser.accountStatus ?? "enabled",
      mustChangePassword: Boolean(rawUser.mustChangePassword),
      deletedAt: rawUser.deletedAt ? new Date(rawUser.deletedAt) : null,
    };

    return {
      user,
      sessionId: result.session.id,
    };
  }
}
