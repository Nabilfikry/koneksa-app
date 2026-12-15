import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { loadEnv } from "../src/config/env.js";
import {
  createObjectStorage,
  S3Storage,
  signRequest,
  type S3Config,
} from "../src/modules/media/media.storage.js";

const config: S3Config = {
  endpoint: "https://s3.contoh.test",
  region: "ap-southeast-1",
  bucket: "gambar",
  accessKeyId: "kunci",
  secretAccessKey: "rahasia",
};
const s3Env = {
  S3_BUCKET: "gambar",
  AWS_ENDPOINT_URL_S3: config.endpoint,
  AWS_ACCESS_KEY_ID: "kunci",
  AWS_SECRET_ACCESS_KEY: "rahasia",
};

describe("Object storage gambar unggahan", () => {
  const objects = new Map<string, { data: Buffer; type?: string }>();
  let server: Server;
  let storage: S3Storage;

  before(async () => {
    server = createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on("data", (c: Buffer) => chunks.push(c));
      req.on("end", () => {
        const key = req.url!;
        if (key.includes("ditolak")) {
          res.writeHead(403).end("<Error><Code>AccessDenied</Code><Id>kunci</Id></Error>");
        } else if (req.method === "PUT") {
          objects.set(key, { data: Buffer.concat(chunks), type: req.headers["content-type"] });
          res.writeHead(200).end();
        } else if (req.method === "DELETE") {
          objects.delete(key);
          res.writeHead(204).end();
        } else {
          const found = objects.get(key);
          res.writeHead(found ? 200 : 404).end(found?.data);
        }
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    storage = new S3Storage({ ...config, endpoint: `http://127.0.0.1:${port}/` });
  });

  after(() => server.close());

  it("menyimpan, membaca, dan menghapus objek di bucket yang dikonfigurasi", async () => {
    const data = Buffer.from([0, 255, 1, 254]);
    await storage.put("media/1", data, "image/png");
    assert.equal(objects.get("/gambar/media/1")?.type, "image/png");
    assert.deepEqual(await storage.get("media/1"), data);
    await storage.delete("media/1");
    assert.equal(await storage.get("media/1"), null);
    await storage.delete("media/1");
  });

  it("melempar kode error S3 tanpa membocorkan isi respons", async () => {
    await assert.rejects(
      () => storage.put("media/ditolak", Buffer.from("x"), "image/png"),
      (e: Error) => /403 AccessDenied/.test(e.message) && !e.message.includes("kunci")
    );
  });

  it("tanda tangan AWS V4 sesuai hasil hitung rujukan", () => {
    const headers = signRequest(
      config,
      "PUT",
      new URL("https://s3.contoh.test/gambar/media/1"),
      Buffer.from("halo"),
      new Date("2026-01-02T03:04:05.678Z")
    );
    assert.equal(headers["x-amz-date"], "20260102T030405Z");
    assert.ok(
      headers.authorization?.endsWith(
        "Signature=e69512f49241aec6fc9fbfc384057cc362e9b367ae0651084839ba8b9784c98e"
      )
    );
  });

  it("aktif hanya bila S3_BUCKET diisi, dan menolak kredensial yang tidak lengkap", () => {
    assert.equal(createObjectStorage(loadEnv({ ...s3Env, S3_BUCKET: "" })), null);
    assert.ok(createObjectStorage(loadEnv(s3Env)) instanceof S3Storage);
    assert.throws(() => loadEnv({ ...s3Env, AWS_SECRET_ACCESS_KEY: "" }), /S3_BUCKET membutuhkan/);
  });
});
