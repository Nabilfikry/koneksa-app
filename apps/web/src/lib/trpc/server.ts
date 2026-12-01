import "server-only";

import { cookies } from "next/headers";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import superjson from "superjson";
import type { AppRouter } from "server/contract";
import { backendUrl } from "@/lib/backend-url";

/**
 * Server-side tRPC client for Next.js Server Components and Route Handlers.
 * Forwards incoming request cookies to NestJS so Better Auth sessions apply on SSR.
 */
export async function createServerTrpcClient() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  return createTRPCClient<AppRouter>({
    links: [
      httpBatchLink({
        url: backendUrl("trpc"),
        transformer: superjson,
        headers() {
          return cookieHeader ? { cookie: cookieHeader } : {};
        },
      }),
    ],
  });
}
