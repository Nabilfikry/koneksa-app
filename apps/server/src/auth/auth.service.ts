import { Inject, Injectable } from "@nestjs/common";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { env, vercelOrigins } from "../config/env.js";
import { DbService } from "../db/db.service.js";
import * as schema from "../db/schema/index.js";
import { MailService } from "../modules/mail/mail.service.js";
import { PUBLIC_REGISTRATION_ROLES, type SessionUser } from "./roles.js";

/** Field yang tidak boleh diubah pengguna lewat /update-user (FR-02.1). */
const PROTECTED_USER_FIELDS = [
  "role",
  "accountStatus",
  "mustChangePassword",
  "deletedAt",
  "email",
  "emailVerified",
] as const;

function createBetterAuth(db: DbService["db"], mail: MailService) {
  const origins = Array.from(
    new Set([
      env.CORS_ORIGIN,
      env.APP_URL,
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      env.BETTER_AUTH_URL,
      // URL production, branch, dan deployment Vercel (preview) ikut dipercaya.
      ...vercelOrigins(),
    ])
  );

  return betterAuth({
    appName: "KONEKSA",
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
        // input: true hanya agar sign-up bisa memilih umkm/mitra; dijaga oleh hook di bawah.
        role: { type: "string", defaultValue: "umkm", input: true },
        accountStatus: { type: "string", defaultValue: "enabled", input: false },
        phone: { type: "string", required: false },
        avatarPath: { type: "string", required: false, input: false },
        mustChangePassword: { type: "boolean", defaultValue: false, input: false },
        deletedAt: { type: "date", required: false, input: false },
      },
    },
    // FR-01.2: setiap login membuat sesi independen; logout hanya mencabut sesi aktif.
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
      // Data sesi ditandatangani & disimpan di cookie selama 5 menit sehingga setiap
      // request tRPC tidak perlu membaca tabel sessions/users. Konsekuensi: perubahan
      // role/status akun oleh admin baru berlaku paling lambat 5 menit kemudian.
      cookieCache: {
        enabled: env.NODE_ENV !== "test",
        maxAge: 5 * 60,
      },
    },
    // FR-01.1: verifikasi email. Mode dev: tautan ditulis ke log + outbox.
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      expiresIn: 60 * 60 * 24,
      sendVerificationEmail: async ({ user, url }) => {
        const link = mail.toAppUrl(url);
        await mail.send({
          to: user.email,
          subject: "Verifikasi email akun KONEKSA",
          text: `Halo ${user.name}, buka tautan berikut untuk memverifikasi email Anda (berlaku 24 jam).`,
          link,
        });
      },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      // Login tetap diizinkan sebelum verifikasi; aksi publikasi & proposal mensyaratkan email terverifikasi.
      requireEmailVerification: false,
      // FR-02.2: token reset 1 jam, sekali pakai, mencabut semua sesi lama.
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await mail.send({
          to: user.email,
          subject: "Atur ulang password KONEKSA",
          text: `Halo ${user.name}, buka tautan berikut untuk mengatur ulang password (berlaku 1 jam). Abaikan jika Anda tidak memintanya.`,
          link: mail.toAppUrl(url),
        });
      },
    },
    rateLimit: {
      enabled: env.NODE_ENV !== "test",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/sign-up/email": { window: 60, max: 5 },
        "/send-verification-email": { window: 60, max: 3 },
        "/request-password-reset": { window: 60, max: 3 },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const requestedRole = typeof user.role === "string" ? user.role : "umkm";
            // FR-01.1: registrasi publik hanya untuk umkm atau mitra.
            if (!(PUBLIC_REGISTRATION_ROLES as readonly string[]).includes(requestedRole)) {
              throw new APIError("BAD_REQUEST", {
                message: "Registrasi publik hanya untuk UMKM atau Mitra Industri",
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
        update: {
          before: async (data, ctx) => {
            if (ctx?.path !== "/update-user") return;
            const clean: Record<string, unknown> = { ...data };
            for (const key of PROTECTED_USER_FIELDS) delete clean[key];
            return { data: clean };
          },
        },
      },
    },
    trustedOrigins: origins,
  });
}

@Injectable()
export class AuthService {
  readonly auth: ReturnType<typeof createBetterAuth>;

  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(MailService) private readonly mailService: MailService
  ) {
    this.auth = createBetterAuth(this.dbService.db, this.mailService);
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
