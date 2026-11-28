import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import superjson from "superjson";
import type { AppRouter } from "server";

describe("tRPC End-to-End Type Inference (Web -> Server)", () => {
  it("provides typed router procedures without manual DTO duplication", () => {
    const client = createTRPCClient<AppRouter>({
      links: [
        httpBatchLink({
          url: "http://127.0.0.1:4000/trpc",
          transformer: superjson,
        }),
      ],
    });

    assert.equal(typeof client.ping.hello.query, "function");
    assert.equal(typeof client.ping.echo.mutate, "function");
    assert.equal(typeof client.auth.me.query, "function");
    assert.equal(typeof client.health.status.query, "function");
  });
});
