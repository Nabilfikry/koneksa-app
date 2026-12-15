/** Potongan skema Zod yang dipakai input beberapa modul, agar pesan galat seragam. */
import { z } from "zod";

export const uuid = z.string().uuid();

export const requiredText = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} minimal ${min} karakter`)
    .max(max, `${label} maksimal ${max} karakter`);

/** Teks opsional; kosong disimpan sebagai `null`. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maksimal ${max} karakter`)
    .optional()
    .nullable()
    .transform((v) => v || null);

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const isoDate = (label: string) => z.string().regex(ISO_DATE, `${label} wajib diisi`);

/** Tanggal opsional `YYYY-MM-DD`; kosong disimpan sebagai `null`. */
export const optionalIsoDate = z
  .string()
  .regex(ISO_DATE, "Format tanggal tidak valid")
  .optional()
  .nullable()
  .transform((v) => v || null);
