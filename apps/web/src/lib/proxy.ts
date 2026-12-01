import type { NextRequest } from "next/server";
import { backendUrl } from "@/lib/backend-url";

/**
 * Runtime HTTP proxy to the NestJS + Fastify backend (dipakai saat development lokal).
 * Di Vercel Services, `/trpc/*` dan `/api/auth/*` diarahkan langsung ke service `api`
 * oleh rewrites sehingga proxy ini tidak dilalui.
 * Preserves cookies, Set-Cookie headers, method, query string, and body.
 */
export async function proxyToBackend(request: NextRequest): Promise<Response> {
  const targetUrl = backendUrl(`${request.nextUrl.pathname}${request.nextUrl.search}`);

  const forwardHeaders = new Headers();
  request.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (lower !== "host" && lower !== "connection" && lower !== "content-length") {
      forwardHeaders.set(key, value);
    }
  });

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const body = hasBody ? await request.arrayBuffer() : undefined;

  const upstream = await fetch(targetUrl, {
    method: request.method,
    headers: forwardHeaders,
    body: body && body.byteLength > 0 ? body : undefined,
    redirect: "manual",
  });

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    if (key.toLowerCase() !== "set-cookie" && key.toLowerCase() !== "content-encoding") {
      responseHeaders.set(key, value);
    }
  });

  const setCookies = upstream.headers.getSetCookie?.() ?? [];
  for (const cookie of setCookies) {
    responseHeaders.append("set-cookie", cookie);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}
