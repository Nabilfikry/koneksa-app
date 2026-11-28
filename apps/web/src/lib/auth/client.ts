"use client";

import { createAuthClient } from "better-auth/react";

/**
 * Better Auth React Client.
 * Menggunakan same-origin `/api/auth` (diprosykan lewat Next.js rewrites / reverse proxy)
 * agar cookie sesi HTTP-only berlaku mulus di SSR dan Client Components.
 */
export const authClient = createAuthClient({
  baseURL:
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
});

export const { signIn, signUp, signOut, useSession } = authClient;
