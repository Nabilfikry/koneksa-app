import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { deflateSync } from "node:zlib";
import { ImageValidationError, validateImage } from "../src/modules/media/media.validate.js";

function crc32(buf: Buffer) {
  let c = 0xffffffff;
  for (const byte of buf) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function png(w = 32, h = 32) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function jpeg(w = 64, h = 48) {
  const sof = Buffer.from([0xff, 0xc0, 0, 11, 8, h >> 8, h & 255, w >> 8, w & 255, 1, 1, 0x11, 0]);
  const app0 = Buffer.concat([
    Buffer.from([0xff, 0xe0, 0, 16]),
    Buffer.from("JFIF\0\x01\x01\0\0\x01\0\x01\0\0"),
  ]);
  const sos = Buffer.from([0xff, 0xda, 0, 8, 1, 1, 0, 0, 63, 0, 1, 2, 3]);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sof, sos, Buffer.from([0xff, 0xd9])]);
}

function webp(w = 100, h = 80) {
  const vp8x = Buffer.alloc(10);
  vp8x.writeUIntLE(w - 1, 4, 3);
  vp8x.writeUIntLE(h - 1, 7, 3);
  const body = Buffer.concat([
    Buffer.from("WEBP"),
    Buffer.from("VP8X"),
    Buffer.from([10, 0, 0, 0]),
    vp8x,
    Buffer.alloc(8),
  ]);
  const size = Buffer.alloc(4);
  size.writeUInt32LE(body.length);
  return Buffer.concat([Buffer.from("RIFF"), size, body]);
}

const rejects = (buf: Buffer, re?: RegExp) =>
  assert.throws(
    () => validateImage(buf),
    (e) => e instanceof ImageValidationError && (!re || re.test(e.message))
  );

describe("validasi gambar unggahan", () => {
  it("menerima PNG, JPEG, dan WebP utuh beserta dimensinya", () => {
    assert.deepEqual(validateImage(png(40, 20)), { mime: "image/png", width: 40, height: 20 });
    assert.deepEqual(validateImage(jpeg(64, 48)), { mime: "image/jpeg", width: 64, height: 48 });
    assert.deepEqual(validateImage(webp(100, 80)), { mime: "image/webp", width: 100, height: 80 });
  });

  it("menolak SVG, HTML, skrip, dan GIF walau berekstensi gambar", () => {
    rejects(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'));
    rejects(Buffer.from("<html><script>alert(1)</script></html>"));
    rejects(Buffer.from("GIF89a" + "x".repeat(40)));
    rejects(Buffer.alloc(0));
  });

  it("menolak polyglot: payload ditempel setelah akhir gambar", () => {
    rejects(Buffer.concat([png(), Buffer.from("<script>alert(1)</script>")]), /tambahan/);
    rejects(Buffer.concat([jpeg(), Buffer.from("<?php system($_GET[0]); ?>")]));
    rejects(Buffer.concat([webp(), Buffer.from("<script>")]));
  });

  it("menolak PNG dengan checksum rusak atau terpotong", () => {
    const bad = png();
    bad[40] ^= 0xff;
    rejects(bad);
    rejects(png().subarray(0, 60));
  });

  it("menolak dimensi di luar batas (termasuk bom dekompresi)", () => {
    rejects(png(20000, 20000), /Dimensi/);
    rejects(png(4, 4), /Dimensi/);
    rejects(jpeg(65535, 65535), /Dimensi/);
  });

  it("menolak berkas melebihi batas ukuran dan WebP animasi", () => {
    rejects(Buffer.concat([png(), Buffer.alloc(1_600_000)]), /Ukuran/);
    const anim = webp();
    anim[20] |= 0x02;
    rejects(anim, /animasi/);
  });
});
