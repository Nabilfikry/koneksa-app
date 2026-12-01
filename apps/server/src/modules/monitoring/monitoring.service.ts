import { Inject, Injectable } from "@nestjs/common";
import { TtlCache } from "../../shared/ttl-cache.js";
import { OrganizationService } from "../organization/organization.service.js";
import { PartnershipService } from "../partnership/partnership.service.js";
import { ProposalService } from "../proposal/proposal.service.js";

/** Agregat monitoring boleh tertinggal paling lama 30 detik (read-only, bukan data transaksi). */
const AGGREGATE_TTL_MS = 30_000;

/**
 * FR-19: dashboard Pemda. Tidak memiliki tabel; hanya menyusun agregat dari
 * service pemilik data. Isi proposal tidak pernah diambil (hanya hitungan).
 */
@Injectable()
export class MonitoringService {
  private readonly cache = new TtlCache(AGGREGATE_TTL_MS);

  constructor(
    @Inject(OrganizationService) private readonly orgs: OrganizationService,
    @Inject(ProposalService) private readonly proposals: ProposalService,
    @Inject(PartnershipService) private readonly partnerships: PartnershipService
  ) {}

  summary() {
    return this.cache.get("summary", async () => {
      const [orgs, proposals, partnerships, stalled] = await Promise.all([
        this.orgs.countsForMonitoring(),
        this.proposals.monitoringCounts(),
        this.partnerships.monitoringSummary(),
        this.partnerships.stalled(6),
      ]);
      return { orgs, proposals, partnerships, stalled };
    });
  }

  /** Statistik ringkas halaman landing; dihitung dari data, bukan angka tetap. */
  publicStats() {
    return this.cache.get("public", async () => {
      const [orgs, partnerships] = await Promise.all([
        this.orgs.publicCounts(),
        this.partnerships.publicCounts(),
      ]);
      return { umkm: orgs.umkm, mitra: orgs.mitra, ...partnerships };
    });
  }
}
