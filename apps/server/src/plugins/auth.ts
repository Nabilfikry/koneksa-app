import { Elysia } from "elysia";
import { auth } from "../lib/auth";

export type Role = "umkm" | "mitra" | "pemda" | "admin";

export const authPlugin = new Elysia({ name: "auth-plugin" })
  .mount("/api/auth", auth.handler)
  .macro({
    auth(enabled: boolean) {
      if (!enabled) return {};
      return {
        async resolve({ status, headers }) {
          const session = await auth.api.getSession({
            headers: headers as Record<string, string>,
          });

          if (!session) {
            return status(401);
          }

          const user = session.user as typeof session.user & {
            role?: string;
            accountStatus?: string;
            deletedAt?: Date | null;
          };

          if (user.accountStatus === "disabled" || user.deletedAt) {
            return status(403);
          }

          return {
            user,
            session: session.session,
          };
        },
      };
    },
    roles(allowedRoles: Role[]) {
      return {
        async resolve({ status, headers }) {
          const session = await auth.api.getSession({
            headers: headers as Record<string, string>,
          });

          if (!session) {
            return status(401);
          }

          const user = session.user as typeof session.user & {
            role?: string;
            accountStatus?: string;
            deletedAt?: Date | null;
          };

          if (user.accountStatus === "disabled" || user.deletedAt) {
            return status(403);
          }

          if (!allowedRoles.includes((user.role as Role) || "umkm")) {
            return status(403);
          }

          return {
            user,
            session: session.session,
          };
        },
      };
    },
  });
