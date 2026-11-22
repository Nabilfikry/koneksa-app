import { describe, expect, it } from "bun:test";
import { app } from "../src";

describe("Ping & Integration API", () => {
  it("GET /api/v1/ping returns pong", async () => {
    const response = await app.handle(
      new Request("http://localhost:3000/api/v1/ping")
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as { message: string; timestamp: string };
    expect(body.message).toBe("pong");
    expect(body.timestamp).toBeDefined();
  });

  it("POST /api/v1/ping/echo returns echoed payload", async () => {
    const payload = { text: "Halo KONEKSA" };
    const response = await app.handle(
      new Request("http://localhost:3000/api/v1/ping/echo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      received: string;
      length: number;
      timestamp: string;
    };
    expect(body.received).toBe("Halo KONEKSA");
    expect(body.length).toBe(12);
  });

  it("POST /api/v1/ping/echo fails on invalid body (validation)", async () => {
    const response = await app.handle(
      new Request("http://localhost:3000/api/v1/ping/echo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: "" }),
      })
    );
    expect(response.status).toBe(422);
    const body = (await response.json()) as { message: string };
    expect(body.message).toBe("Validasi input gagal");
  });
});
