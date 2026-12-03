import { Inject, Injectable, type OnModuleDestroy } from "@nestjs/common";
import type { AccountStage, OrgType } from "../../shared/domain.js";
import { TtlCache } from "../../shared/ttl-cache.js";
import { AuditService } from "../audit/audit.service.js";
import { NotificationService } from "../notification/notification.service.js";
import { OrganizationService } from "../organization/organization.service.js";
import { PartnershipService } from "../partnership/partnership.service.js";
import { ProposalService } from "../proposal/proposal.service.js";

/**
 * Agregat monitoring boleh tertinggal paling lama 10 detik (read-only). Cache juga dibuang
 * setiap ada peristiwa domain baru (akun terdaftar, proposal, kemitraan) agar Pemda
 * melihat perubahan hampir seketika.
 */
const AGGREGATE_TTL_MS = 10_000;

/**
 * FR-19 / FR-29: area Pemda. Tidak memiliki tabel; menyusun data dari service pemilik.
 * Isi proposal tidak pernah diambil (hanya hitungan).
 */
@Injectable()
export class MonitoringService implements OnModuleDestroy {
  private readonly cache = new TtlCache(AGGREGATE_TTL_MS);
  private readonly unsubscribe: () => void;

  constructor(
    @Inject(OrganizationService) private readonly orgs: OrganizationService,
    @Inject(ProposalService) private readonly proposals: ProposalService,
    @Inject(PartnershipService) private readonly partnerships: PartnershipService,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(NotificationService) notifications: NotificationService
  ) {
    this.unsubscribe = notifications.subscribe(() => this.cache.clear());
  }

  onModuleDestroy() {
    this.unsubscribe();
  }

  summary() {
    return this.cache.get("summary", async () => {
      const [orgs, accounts, proposals, partnerships, stalled] = await Promise.all([
        this.orgs.countsForMonitoring(),
        this.orgs.accountFunnel(),
        this.proposals.monitoringCounts(),
        this.partnerships.monitoringSummary(),
        this.partnerships.stalled(6),
      ]);
      return { orgs, accounts, proposals, partnerships, stalled };
    });
  }

  /** Daftar pelaku usaha (tanpa cache: akun baru harus langsung terlihat). */
  async accounts(input: { role?: OrgType; stage?: AccountStage; q?: string }) {
    const res = await this.orgs.accountsForMonitoring(input);
    const counts = await this.partnerships.countsByOrgs(
      res.items.map((i) => i.org?.id).filter((x): x is string => !!x)
    );
    return {
      ...res,
      items: res.items.map((i) => ({
        ...i,
        partnerships: (i.org && counts.get(i.org.id)) || { total: 0, active: 0, completed: 0 },
      })),
    };
  }

  /** Detail satu pelaku usaha: profil, produk, kebutuhan, hitungan proposal, kemitraan, riwayat. */
  async account(userId: string) {
    const detail = await this.orgs.accountDetail(userId);
    const orgId = detail.org?.id;
    const [partnerships, proposals, timeline] = await Promise.all([
      orgId ? this.partnerships.listForOrg(orgId) : Promise.resolve([]),
      orgId ? this.proposals.countsForOrg(orgId) : Promise.resolve([]),
      Promise.all([
        orgId ? this.audit.listForEntities("organization", [orgId]) : Promise.resolve([]),
        this.audit.listForEntities("user", [userId]),
      ]).then(([a, b]) =>
        [...a, ...b].sort((x, y) => x.createdAt.getTime() - y.createdAt.getTime())
      ),
    ]);
    return { ...detail, partnerships, proposals, timeline };
  }

  invalidate() {
    this.cache.clear();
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
