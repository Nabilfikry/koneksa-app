import { createHash, randomUUID } from "node:crypto";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { TRPCError } from "@trpc/server";
import { and, count, eq, inArray, lt } from "drizzle-orm";
import { DbService } from "../../db/db.service.js";
import { mediaFiles } from "../../db/schema/media.js";
import { OBJECT_STORAGE, type ObjectStorage } from "./media.storage.js";
import { ImageValidationError, validateImage, type ImageInfo } from "./media.validate.js";

/** Batas unggahan per akun agar penyimpanan tidak bisa dipenuhi satu pengguna. */
const MAX_FILES_PER_USER = 60;
/** Unggahan baru belum boleh dibersihkan: formulirnya mungkin masih terbuka dan belum disimpan. */
const UNUSED_GRACE_MS = 24 * 60 * 60 * 1000;
const UPLOAD_PATH_PREFIX = "/api/uploads/";

export const uploadPath = (id: string) => `${UPLOAD_PATH_PREFIX}${id}`;

/**
 * Pemilik tabel media_files. Isi gambar berada di object storage (`storage_key`), atau di kolom
 * `data` bila object storage tidak dikonfigurasi dan untuk unggahan lama.
 */
@Injectable()
export class MediaService {
  private readonly logger = new Logger("Media");

  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage | null
  ) {}

  private get db() {
    return this.dbService.db;
  }

  /** Validasi biner ketat lalu simpan; unggahan identik oleh akun yang sama dipakai ulang. */
  async upload(userId: string, base64: string) {
    const data = Buffer.from(base64, "base64");
    let info: ImageInfo;
    try {
      info = validateImage(data);
    } catch (err) {
      if (err instanceof ImageValidationError)
        throw new TRPCError({ code: "BAD_REQUEST", message: err.message });
      throw err;
    }
    const sha256 = createHash("sha256").update(data).digest("hex");
    // Waktu diperbarui agar unggahan yang dipakai ulang mendapat masa tenggang baru.
    const [existing] = await this.db
      .update(mediaFiles)
      .set({ createdAt: new Date() })
      .where(and(eq(mediaFiles.ownerUserId, userId), eq(mediaFiles.sha256, sha256)))
      .returning({ id: mediaFiles.id });
    if (existing) return { url: uploadPath(existing.id), ...info };

    const [{ n }] = (await this.db
      .select({ n: count() })
      .from(mediaFiles)
      .where(eq(mediaFiles.ownerUserId, userId))) as [{ n: number }];
    if (Number(n) >= MAX_FILES_PER_USER)
      throw new TRPCError({
        code: "TOO_MANY_REQUESTS",
        message: `Batas ${MAX_FILES_PER_USER} gambar unggahan tercapai. Gunakan tautan URL atau hubungi admin.`,
      });

    const id = randomUUID();
    const storageKey = await this.store(id, data, info.mime);
    try {
      await this.db.insert(mediaFiles).values({
        id,
        ownerUserId: userId,
        mime: info.mime,
        width: info.width,
        height: info.height,
        sizeBytes: data.length,
        sha256,
        storageKey,
        data: storageKey ? null : data,
      });
    } catch (err) {
      if (storageKey) await this.deleteObjects([storageKey]);
      throw err;
    }
    return { url: uploadPath(id), ...info };
  }

  async read(id: string) {
    const [row] = await this.db
      .select({ mime: mediaFiles.mime, data: mediaFiles.data, storageKey: mediaFiles.storageKey })
      .from(mediaFiles)
      .where(eq(mediaFiles.id, id));
    if (!row) return null;
    const data = row.storageKey ? await this.storage?.get(row.storageKey) : row.data;
    if (!data) {
      this.logger.error(`Isi gambar ${id} tidak ditemukan di penyimpanan`);
      return null;
    }
    return { mime: row.mime, data };
  }

  /** URL unggahan akun yang sudah lewat masa tenggang; pemanggil menentukan mana yang dipakai. */
  async expiredUrls(userId: string): Promise<string[]> {
    const rows = await this.db
      .select({ id: mediaFiles.id })
      .from(mediaFiles)
      .where(and(eq(mediaFiles.ownerUserId, userId), lt(mediaFiles.createdAt, graceCutoff())));
    return rows.map((r) => uploadPath(r.id));
  }

  /** Menghapus unggahan akun yang tidak dipakai. Masa tenggang diperiksa ulang saat menghapus. */
  async discard(userId: string, urls: string[]): Promise<number> {
    if (urls.length === 0) return 0;
    const ids = urls.map((u) => u.slice(UPLOAD_PATH_PREFIX.length));
    const removed = await this.db
      .delete(mediaFiles)
      .where(
        and(
          eq(mediaFiles.ownerUserId, userId),
          inArray(mediaFiles.id, ids),
          lt(mediaFiles.createdAt, graceCutoff())
        )
      )
      .returning({ storageKey: mediaFiles.storageKey });
    await this.deleteObjects(removed.flatMap((r) => r.storageKey ?? []));
    return removed.length;
  }

  private async store(id: string, data: Buffer, mime: string): Promise<string | null> {
    if (!this.storage) return null;
    const key = `media/${id}`;
    try {
      await this.storage.put(key, data, mime);
    } catch (err) {
      this.logger.error(err instanceof Error ? err.message : String(err));
      throw new TRPCError({
        code: "SERVICE_UNAVAILABLE",
        message: "Penyimpanan gambar sedang bermasalah. Coba lagi beberapa saat.",
        cause: err,
      });
    }
    return key;
  }

  /** Kegagalan hanya dicatat: barisnya sudah tidak ada, jadi objek sisa tidak bisa diakses lagi. */
  private async deleteObjects(keys: string[]) {
    const results = await Promise.allSettled(keys.map((key) => this.storage?.delete(key)));
    results.forEach((r, i) => {
      if (r.status === "rejected") this.logger.warn(`Objek ${keys[i]} gagal dihapus: ${r.reason}`);
    });
  }
}

const graceCutoff = () => new Date(Date.now() - UNUSED_GRACE_MS);
