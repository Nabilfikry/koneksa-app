/** Kompres gambar di browser sebelum diunggah: ubah ukuran, enkode ulang (membuang EXIF/metadata). */

const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
export const IMAGE_ACCEPT = ACCEPTED.join(",");
const MAX_SOURCE_BYTES = 15 * 1024 * 1024;
const TARGET_BYTES = 900_000;

export class ImageCompressError extends Error {}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function compressImage(file: File, maxSide: number): Promise<Blob> {
  if (!ACCEPTED.includes(file.type))
    throw new ImageCompressError("Format tidak didukung. Gunakan JPEG, PNG, atau WebP.");
  if (file.size > MAX_SOURCE_BYTES) throw new ImageCompressError("Ukuran file maksimal 15 MB.");

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ImageCompressError("File gambar rusak atau tidak dapat dibaca.");
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(16, Math.round(bitmap.width * scale));
  const h = Math.max(16, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new ImageCompressError("Browser tidak mendukung kompresi gambar.");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  let quality = 0.85;
  let blob = await toBlob(canvas, "image/webp", quality);
  while (blob && blob.type === "image/webp" && blob.size > TARGET_BYTES && quality > 0.4) {
    quality -= 0.15;
    blob = await toBlob(canvas, "image/webp", quality);
  }
  if (!blob || blob.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg", 0.8);
  if (!blob) throw new ImageCompressError("Gagal memproses gambar.");
  if (blob.size > 1_400_000)
    throw new ImageCompressError("Gambar masih terlalu besar setelah dikompres.");
  return blob;
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
