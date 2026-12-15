/**
 * `bun run test:storage`: memeriksa object storage yang dikonfigurasi (`S3_BUCKET`, `AWS_*`).
 * Menulis satu objek uji di `uji/` lalu menghapusnya kembali; objek lain tidak disentuh.
 */
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { after, describe, it } from "node:test";
import { createObjectStorage, S3Storage } from "../../src/modules/media/media.storage.js";
import { env } from "../../src/config/env.js";

describe("Object storage yang dikonfigurasi", () => {
  const storage = createObjectStorage();
  const key = `uji/${randomUUID()}`;
  after(() => storage?.delete(key));

  it("S3_BUCKET dan kredensialnya diisi", () => {
    assert.ok(storage, "S3_BUCKET kosong di apps/server/.env, gambar disimpan di PostgreSQL.");
  });

  it("menulis, membaca, lalu menghapus berkas 1,5 MB secara utuh", async () => {
    assert.ok(storage, "Object storage belum dikonfigurasi");
    const data = randomBytes(1_500_000);
    await storage.put(key, data, "application/octet-stream");
    assert.ok((await storage.get(key))?.equals(data), "Isi yang dibaca berbeda");
    await storage.delete(key);
    assert.equal(await storage.get(key), null);
  });

  it("menolak kredensial yang salah", async () => {
    assert.ok(storage, "Object storage belum dikonfigurasi");
    const wrong = new S3Storage({
      endpoint: env.AWS_ENDPOINT_URL_S3!,
      region: env.AWS_REGION,
      bucket: env.S3_BUCKET!,
      accessKeyId: env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: "salah",
    });
    await assert.rejects(() => wrong.put(key, Buffer.from("x"), "text/plain"), /403/);
  });
});
