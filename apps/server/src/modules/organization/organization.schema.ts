import { z } from "zod";
import { CATEGORIES, COLLAB_TYPES, PARTNER_KINDS } from "../../shared/domain.js";
import { optionalIsoDate, optionalText, requiredText } from "../../shared/validation.js";

/** Gambar dari URL eksternal https atau hasil unggahan sendiri (/api/uploads/<uuid>). */
const UPLOAD_REF =
  /^\/api\/uploads\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const optionalInt = (min: number, max: number, label: string) =>
  z
    .number({ message: `${label} harus berupa angka` })
    .int(`${label} harus bilangan bulat`)
    .min(min, `${label} minimal ${min}`)
    .max(max, `${label} maksimal ${max}`)
    .optional()
    .nullable()
    .transform((v) => v ?? null);

const imageUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .nullable()
  .refine(
    (v) => !v || /^https:\/\//.test(v) || UPLOAD_REF.test(v),
    "URL gambar harus diawali https:// atau berasal dari unggahan"
  )
  .transform((v) => (v ? v : null));

export const orgProfileInput = z.object({
  name: requiredText(3, 100, "Nama"),
  category: z.enum(CATEGORIES, { message: "Pilih kategori" }),
  city: requiredText(3, 60, "Kota/kabupaten"),
  address: optionalText(200),
  description: requiredText(20, 1500, "Deskripsi"),
  contactPhone: optionalText(30),
  logoUrl: imageUrl,
  // UMKM
  productionCapacity: optionalText(100),
  foundedYear: z.coerce.number().int().min(1950).max(2100).optional().nullable(),
  // Mitra
  partnerKind: z.enum(PARTNER_KINDS).optional().nullable(),
  supportTypes: z.array(z.enum(COLLAB_TYPES)).max(COLLAB_TYPES.length).default([]),
  supportOffered: optionalText(600),
});
export type OrgProfileInput = z.infer<typeof orgProfileInput>;

export const productInput = z
  .object({
    name: requiredText(3, 100, "Nama produk"),
    priceIdr: z.coerce
      .number()
      .int("Harga harus bilangan bulat")
      .min(0, "Harga tidak boleh negatif")
      .max(1_000_000_000),
    unit: z.string().trim().min(1).max(20).default("pcs"),
    description: z.string().trim().max(1000).default(""),
    imageUrl,
    minOrderQty: optionalInt(1, 1_000_000, "Minimal order"),
    wholesalePriceIdr: optionalInt(0, 1_000_000_000, "Harga grosir"),
    netContent: optionalText(40),
    shelfLife: optionalText(40),
    leadTimeDays: optionalInt(0, 365, "Lead time"),
  })
  .refine((v) => v.wholesalePriceIdr == null || v.wholesalePriceIdr <= v.priceIdr, {
    message: "Harga grosir tidak boleh lebih tinggi dari harga eceran",
    path: ["wholesalePriceIdr"],
  });
export type ProductInput = z.infer<typeof productInput>;

export const needInput = z.object({
  type: z.enum(COLLAB_TYPES, { message: "Pilih jenis kebutuhan" }),
  title: requiredText(5, 120, "Judul"),
  description: requiredText(10, 1500, "Deskripsi"),
  volume: optionalText(160),
  region: optionalText(120),
  budget: optionalText(120),
  deadline: optionalIsoDate,
});
export type NeedInput = z.infer<typeof needInput>;

export const directorySearchInput = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.enum(CATEGORIES).optional(),
  needType: z.enum(COLLAB_TYPES).optional(),
  city: z.string().trim().max(60).optional(),
  verifiedOnly: z.boolean().optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(48).default(12),
});
export type DirectorySearchInput = z.infer<typeof directorySearchInput>;

export const mitraSearchInput = z.object({
  q: z.string().trim().max(100).optional(),
  supportType: z.enum(COLLAB_TYPES).optional(),
  partnerKind: z.enum(PARTNER_KINDS).optional(),
});
export type MitraSearchInput = z.infer<typeof mitraSearchInput>;
