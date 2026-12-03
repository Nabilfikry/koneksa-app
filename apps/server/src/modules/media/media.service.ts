import { createHash } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import { TRPCError } from "@trpc/server";
import { and, count, eq } from "drizzle-orm";
import { DbService } from "../../db/db.service.js";
import { mediaFiles } from "../../db/schema/index.js";
import { ImageValidationError, validateImage } from "./media.validate.js";

/** Batas unggahan per akun agar penyimpanan tidak bisa dipenuhi satu pengguna. */
const MAX_FILES_PER_USER = 60;
const UPLOAD_PATH_PREFIX = "/api/uploads/";

export const uploadPath = (id: string) => `${UPLOAD_PATH_PREFIX}${id}`;

@Injectable()
export class MediaService {
  constructor(@Inject(DbService) private readonly dbService: DbService) {}

  private get db() {
    return this.dbService.db;
  }

  /** Validasi biner ketat lalu simpan; unggahan identik oleh akun yang sama dipakai ulang. */
  async upload(userId: string, base64: string) {
    const data = Buffer.from(base64, "base64");
    let info;
    try {
      info = validateImage(data);
    } catch (err) {
      if (err instanceof ImageValidationError)
        throw new TRPCError({ code: "BAD_REQUEST", message: err.message });
      throw err;
    }
    const sha256 = createHash("sha256").update(data).digest("hex");
    const [existing] = await this.db
      .select({ id: mediaFiles.id })
      .from(mediaFiles)
      .where(and(eq(mediaFiles.ownerUserId, userId), eq(mediaFiles.sha256, sha256)));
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

    const [row] = await this.db
      .insert(mediaFiles)
      .values({
        ownerUserId: userId,
        mime: info.mime,
        width: info.width,
        height: info.height,
        sizeBytes: data.length,
        sha256,
        data,
      })
      .returning({ id: mediaFiles.id });
    return { url: uploadPath(row!.id), ...info };
  }

  async read(id: string) {
    const [row] = await this.db
      .select({ mime: mediaFiles.mime, data: mediaFiles.data })
      .from(mediaFiles)
      .where(eq(mediaFiles.id, id));
    return row ?? null;
  }
}
