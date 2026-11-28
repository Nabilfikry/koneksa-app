"use client";

import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";

/**
 * Better Auth React Client. Memakai same-origin `/api/auth` (di-proxy ke NestJS)
 * agar cookie sesi httpOnly berlaku di SSR maupun Client Components.
 */
export const authClient = createAuthClient({
  baseURL:
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  plugins: [inferAdditionalFields({ user: { role: { type: "string", required: false } } })],
});

export const { signIn, signUp, signOut, useSession } = authClient;
