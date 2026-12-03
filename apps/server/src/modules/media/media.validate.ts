/**
 * Validasi biner gambar tanpa dependensi: tanda tangan (magic bytes), struktur penuh format,
 * dimensi, dan akhir berkas harus tepat. Berkas polyglot (gambar + payload tambahan di ujung),
 * SVG, GIF animasi, dan format lain ditolak. Format yang diterima: JPEG, PNG, WebP statis.
 */

export const MAX_IMAGE_BYTES = 1_500_000;
export const MAX_IMAGE_SIDE = 4096;
export const MIN_IMAGE_SIDE = 16;

export type ImageMime = "image/jpeg" | "image/png" | "image/webp";

export interface ImageInfo {
  mime: ImageMime;
  width: number;
  height: number;
}

export class ImageValidationError extends Error {}

const fail = (msg: string): never => {
  throw new ImageValidationError(msg);
};

let crcTable: Uint32Array | null = null;
function crc32(buf: Buffer, start: number, end: number) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (let i = start; i < end; i++) c = crcTable[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function parsePng(b: Buffer): ImageInfo {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length < 45 || !sig.every((v, i) => b[i] === v)) fail("PNG tidak valid");
  let pos = 8;
  let width = 0;
  let height = 0;
  let sawIdat = false;
  let first = true;
  while (pos + 12 <= b.length) {
    const len = b.readUInt32BE(pos);
    const typeStart = pos + 4;
    const dataStart = pos + 8;
    const crcPos = dataStart + len;
    if (len > b.length || crcPos + 4 > b.length) fail("Struktur PNG rusak");
    const type = b.toString("latin1", typeStart, typeStart + 4);
    if (b.readUInt32BE(crcPos) !== crc32(b, typeStart, crcPos)) fail("Checksum PNG tidak cocok");
    if (first) {
      if (type !== "IHDR" || len !== 13) fail("Header PNG tidak valid");
      width = b.readUInt32BE(dataStart);
      height = b.readUInt32BE(dataStart + 4);
      first = false;
    } else if (type === "acTL") {
      fail("PNG animasi tidak didukung");
    } else if (type === "IDAT") {
      sawIdat = true;
    } else if (type === "IEND") {
      if (!sawIdat || len !== 0) fail("PNG tidak lengkap");
      if (crcPos + 4 !== b.length) fail("Ada data tambahan setelah akhir PNG");
      return { mime: "image/png", width, height };
    }
    pos = crcPos + 4;
  }
  return fail("PNG terpotong");
}

function parseJpeg(b: Buffer): ImageInfo {
  if (b.length < 30 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) fail("JPEG tidak valid");
  if (b[b.length - 2] !== 0xff || b[b.length - 1] !== 0xd9)
    fail("JPEG terpotong atau bermuatan tambahan");
  let pos = 2;
  while (pos + 4 <= b.length) {
    if (b[pos] !== 0xff) fail("Struktur JPEG rusak");
    let marker = b[pos + 1]!;
    while (marker === 0xff && pos + 2 < b.length) {
      pos++;
      marker = b[pos + 1]!;
    }
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      pos += 2;
      continue;
    }
    if (marker === 0xd9) break;
    const len = b.readUInt16BE(pos + 2);
    if (len < 2 || pos + 2 + len > b.length) fail("Segmen JPEG rusak");
    // SOF0–SOF15 kecuali DHT(C4), JPG(C8), DAC(CC)
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      if (marker !== 0xc0 && marker !== 0xc1 && marker !== 0xc2)
        fail("Mode kompresi JPEG tidak didukung");
      if (len < 8) fail("Header JPEG rusak");
      return {
        mime: "image/jpeg",
        height: b.readUInt16BE(pos + 5),
        width: b.readUInt16BE(pos + 7),
      };
    }
    if (marker === 0xda) fail("JPEG tanpa header ukuran");
    pos += 2 + len;
  }
  return fail("JPEG tidak memiliki header ukuran");
}

function parseWebp(b: Buffer): ImageInfo {
  if (
    b.length < 30 ||
    b.toString("latin1", 0, 4) !== "RIFF" ||
    b.toString("latin1", 8, 12) !== "WEBP"
  )
    fail("WebP tidak valid");
  if (b.readUInt32LE(4) + 8 !== b.length)
    fail("Ukuran WebP tidak konsisten atau ada data tambahan");
  const chunk = b.toString("latin1", 12, 16);
  if (chunk === "VP8X") {
    if (b[20]! & 0x02) fail("WebP animasi tidak didukung");
    return {
      mime: "image/webp",
      width: 1 + (b[24]! | (b[25]! << 8) | (b[26]! << 16)),
      height: 1 + (b[27]! | (b[28]! << 8) | (b[29]! << 16)),
    };
  }
  if (chunk === "VP8L") {
    if (b[20] !== 0x2f) fail("WebP lossless tidak valid");
    const bits = b.readUInt32LE(21);
    return { mime: "image/webp", width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
  }
  if (chunk === "VP8 ") {
    if (b[23] !== 0x9d || b[24] !== 0x01 || b[25] !== 0x2a) fail("WebP lossy tidak valid");
    return {
      mime: "image/webp",
      width: b.readUInt16LE(26) & 0x3fff,
      height: b.readUInt16LE(28) & 0x3fff,
    };
  }
  return fail("Jenis WebP tidak dikenali");
}

/** Melempar `ImageValidationError` bila berkas bukan gambar JPEG/PNG/WebP statis yang utuh. */
export function validateImage(buf: Buffer): ImageInfo {
  if (buf.length === 0) fail("Berkas kosong");
  if (buf.length > MAX_IMAGE_BYTES)
    fail(`Ukuran berkas maksimal ${Math.round(MAX_IMAGE_BYTES / 1000)} KB setelah kompresi`);
  let info: ImageInfo;
  if (buf[0] === 0x89) info = parsePng(buf);
  else if (buf[0] === 0xff) info = parseJpeg(buf);
  else if (buf[0] === 0x52) info = parseWebp(buf);
  else return fail("Format tidak didukung. Gunakan JPEG, PNG, atau WebP");
  if (
    info.width < MIN_IMAGE_SIDE ||
    info.height < MIN_IMAGE_SIDE ||
    info.width > MAX_IMAGE_SIDE ||
    info.height > MAX_IMAGE_SIDE
  )
    fail(`Dimensi gambar harus ${MIN_IMAGE_SIDE}–${MAX_IMAGE_SIDE} piksel`);
  return info;
}
