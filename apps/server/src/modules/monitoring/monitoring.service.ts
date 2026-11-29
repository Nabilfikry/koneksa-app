import { Inject, Injectable } from "@nestjs/common";
import { OrganizationService } from "../organization/organization.service.js";
import { PartnershipService } from "../partnership/partnership.service.js";
import { ProposalService } from "../proposal/proposal.service.js";

/**
 * FR-19: dashboard Pemda. Tidak memiliki tabel; hanya menyusun agregat dari
 * service pemilik data. Isi proposal tidak pernah diambil (hanya hitungan).
 */
@Injectable()
export class MonitoringService {
  constructor(
    @Inject(OrganizationService) private readonly orgs: OrganizationService,
    @Inject(ProposalService) private readonly proposals: ProposalService,
    @Inject(PartnershipService) private readonly partnerships: PartnershipService
  ) {}

  async summary() {
    const [orgs, proposals, partnerships, stalled] = await Promise.all([
      this.orgs.countsForMonitoring(),
      this.proposals.monitoringCounts(),
      this.partnerships.monitoringSummary(),
      this.partnerships.stalled(6),
    ]);
    return { orgs, proposals, partnerships, stalled };
  }

  /** Statistik ringkas halaman landing; dihitung dari data, bukan angka tetap. */
  async publicStats() {
    const [orgs, partnerships] = await Promise.all([
      this.orgs.publicCounts(),
      this.partnerships.publicCounts(),
    ]);
    return { umkm: orgs.umkm, mitra: orgs.mitra, ...partnerships };
  }
}
