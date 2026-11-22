import { describe, expect, it } from "bun:test";
import { app } from "../src";

describe("Health Check API", () => {
  it("GET /api/health returns 200 with ok status", async () => {
    const response = await app.handle(
      new Request("http://localhost:3000/api/health")
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      status: string;
      version: string;
      environment: string;
    };
    expect(body.status).toBe("ok");
    expect(body.version).toBe("1.0.0");
    expect(body.environment).toBeDefined();
  });

  it("GET / returns root API running status", async () => {
    const response = await app.handle(new Request("http://localhost:3000/"));
    expect(response.status).toBe(200);
    const body = (await response.json()) as { name: string; status: string };
    expect(body.name).toBe("KONEKSA API");
    expect(body.status).toBe("running");
  });
});
