// Kontrak untuk apps/web: tipe AppRouter + konstanta domain (runtime, tanpa dependensi server).
export type { AppRouter } from "./trpc/trpc.service.js";
export type { Role, SessionUser } from "./shared/roles.js";
export * from "./shared/domain.js";
