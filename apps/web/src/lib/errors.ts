import { TRPCClientError } from "@trpc/client";

/** Pesan error yang aman ditampilkan ke pengguna (server sudah menyaring detail internal). */
export function errorMessage(err: unknown, fallback = "Terjadi kesalahan. Coba lagi."): string {
  if (err instanceof TRPCClientError) return err.message || fallback;
  if (err && typeof err === "object" && "message" in err && typeof err.message === "string") {
    return err.message || fallback;
  }
  return fallback;
}

/** Error per-field dari validasi Zod di server. */
export function fieldErrors(err: unknown): Record<string, string> {
  if (!(err instanceof TRPCClientError)) return {};
  const raw = (err.data as { zodError?: Record<string, string[] | undefined> | null } | undefined)
    ?.zodError;
  if (!raw) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) if (v?.[0]) out[k] = v[0];
  return out;
}
