import { TRPCError } from "@trpc/server";

export const VALID_ROLES = ["umkm", "mitra", "pemda", "admin"] as const;
export type Role = (typeof VALID_ROLES)[number];

export const PUBLIC_REGISTRATION_ROLES = ["umkm", "mitra"] as const;
export type PublicRegistrationRole = (typeof PUBLIC_REGISTRATION_ROLES)[number];

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: string;
  accountStatus: string;
  mustChangePassword: boolean;
  deletedAt: Date | null;
}

/**
 * Ensures the caller holds an active, enabled, non-deleted session.
 */
export function assertAuthenticated(user: SessionUser | null): asserts user is SessionUser {
  if (!user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Autentikasi diperlukan untuk mengakses resource ini",
    });
  }
  if (user.accountStatus === "disabled" || user.deletedAt !== null) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Akun dinonaktifkan atau sudah dihapus",
    });
  }
}

/**
 * Ensures the authenticated user matches one of the allowed RBAC roles.
 */
export function assertRole(user: SessionUser, allowedRoles: readonly Role[]): void {
  if (!allowedRoles.includes(user.role as Role)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Anda tidak memiliki izin untuk melakukan aksi ini",
    });
  }
}

/**
 * Enforces resource ownership server-side. Returns NOT_FOUND by default to avoid leaking existence.
 */
export function assertOwnership(ownerId: string, actorId: string, actorRole?: string): void {
  if (actorRole === "admin") {
    return;
  }
  if (ownerId !== actorId) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Resource tidak ditemukan",
    });
  }
}
