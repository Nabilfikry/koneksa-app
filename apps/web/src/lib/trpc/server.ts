import "server-only";

import { cookies } from "next/headers";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import superjson from "superjson";
import type { AppRouter } from "server";

function getBackendUrl() {
  return (
    process.env.BACKEND_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"
  );
}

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
        url: `${getBackendUrl()}/trpc`,
        transformer: superjson,
        headers() {
          return cookieHeader ? { cookie: cookieHeader } : {};
        },
      }),
    ],
  });
}
