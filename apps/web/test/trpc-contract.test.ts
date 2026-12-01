import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import superjson from "superjson";
import { PARTNERSHIP_STATUSES, type AppRouter } from "server/contract";

describe("Kontrak tRPC end-to-end (web -> server)", () => {
  it("menyediakan procedure modul KONEKSA Core dengan tipe dari server", () => {
    const client = createTRPCClient<AppRouter>({
      links: [httpBatchLink({ url: "http://127.0.0.1:4000/trpc", transformer: superjson })],
    });

    assert.equal(typeof client.auth.me.query, "function");
    assert.equal(typeof client.directory.search.query, "function");
    assert.equal(typeof client.proposal.send.mutate, "function");
    assert.equal(typeof client.partnership.approveAgreement.mutate, "function");
    assert.equal(typeof client.monitoring.summary.query, "function");
  });

  it("mengekspor konstanta domain bersama dari paket server", () => {
    assert.deepEqual(PARTNERSHIP_STATUSES, [
      "drafting",
      "awaiting_approval",
      "ongoing",
      "completion_requested",
      "completed",
      "cancelled",
    ]);
  });
});
