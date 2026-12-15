import { Inject, Injectable, Logger } from "@nestjs/common";
import { eq, inArray } from "drizzle-orm";
import { DbService } from "../../db/db.service.js";
import { organizations, products } from "../../db/schema/organization.js";
import { MediaService } from "../media/index.js";

/** Membuang gambar unggahan yang tidak lagi dipakai logo organisasi atau foto produk mana pun. */
@Injectable()
export class ImageCleanupService {
  private readonly logger = new Logger("ImageCleanup");

  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(MediaService) private readonly media: MediaService
  ) {}

  /**
   * Dipanggil setelah perubahan gambar tersimpan. Kegagalannya tidak menggagalkan penyimpanan;
   * sisa gambar dicoba lagi pada perubahan gambar berikutnya.
   */
  async prune(orgId: string): Promise<void> {
    try {
      const db = this.dbService.db;
      const [org] = await db
        .select({ ownerUserId: organizations.ownerUserId })
        .from(organizations)
        .where(eq(organizations.id, orgId));
      if (!org) return;
      const expired = await this.media.expiredUrls(org.ownerUserId);
      if (expired.length === 0) return;
      // Diperiksa di semua organisasi: URL unggahan bisa ditempel di profil lain.
      const [logos, photos] = await Promise.all([
        db
          .select({ url: organizations.logoUrl })
          .from(organizations)
          .where(inArray(organizations.logoUrl, expired)),
        db
          .select({ url: products.imageUrl })
          .from(products)
          .where(inArray(products.imageUrl, expired)),
      ]);
      const used = new Set([...logos, ...photos].map((r) => r.url));
      await this.media.discard(
        org.ownerUserId,
        expired.filter((url) => !used.has(url))
      );
    } catch (err) {
      this.logger.warn(`Pembersihan gambar organisasi ${orgId} gagal: ${String(err)}`);
    }
  }
}
