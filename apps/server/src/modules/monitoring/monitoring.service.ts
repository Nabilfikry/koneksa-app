import { Inject, Injectable, type OnModuleDestroy } from "@nestjs/common";
import { TtlCache } from "../../shared/ttl-cache.js";
import {
  AccountService,
  type BusinessAccountFilter,
  type OrganizationCorrelation,
} from "../account/index.js";
import { AuditService, type AuditActor } from "../audit/index.js";
import { NotificationService } from "../notification/index.js";
import {
  DirectoryService,
  NeedService,
  OrganizationService,
  ProductService,
} from "../organization/index.js";
import {
  PartnershipQueryService,
  PartnershipService,
  type PartnershipFilter,
} from "../partnership/index.js";
import { ProposalService } from "../proposal/index.js";
import type { VerifyInput } from "./monitoring.schema.js";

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
    @Inject(AccountService) private readonly accounts: AccountService,
    @Inject(OrganizationService) private readonly orgs: OrganizationService,
    @Inject(ProductService) private readonly products: ProductService,
    @Inject(NeedService) private readonly needs: NeedService,
    @Inject(DirectoryService) private readonly directory: DirectoryService,
    @Inject(ProposalService) private readonly proposals: ProposalService,
    @Inject(PartnershipQueryService) private readonly partnerships: PartnershipQueryService,
    @Inject(PartnershipService) private readonly partnershipCommands: PartnershipService,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(NotificationService) notifications: NotificationService
  ) {
    this.unsubscribe = notifications.subscribe(() => this.cache.clear());
  }

  onModuleDestroy() {
    this.unsubscribe();
  }

  /** Fragmen SQL milik modul organization untuk filter & agregat di modul account. */
  private get correlation(): OrganizationCorrelation {
    return {
      stage: (accountId) => this.orgs.stageSql(accountId),
      nameMatches: (accountId, q) => this.orgs.nameMatchesSql(accountId, q),
    };
  }

  summary() {
    return this.cache.get("summary", async () => {
      const [orgs, accounts, proposals, partnerships, stalled] = await Promise.all([
        this.orgs.countsForMonitoring(),
        this.accountFunnel(),
        this.proposals.monitoringCounts(),
        this.partnerships.monitoringSummary(),
        this.partnerships.stalled(6),
      ]);
      return { orgs, accounts, proposals, partnerships, stalled };
    });
  }

  private async accountFunnel() {
    const funnel = await this.accounts.businessFunnel(this.correlation.stage);
    const orgs = await this.orgs.summariesByOwner(funnel.latest.map((a) => a.userId));
    return {
      ...funnel,
      latest: funnel.latest.map((a) => {
        const org = orgs.get(a.userId);
        return { ...a, stage: this.orgs.stageOf(org), orgName: org?.name ?? null };
      }),
    };
  }

  partnershipList(filter: PartnershipFilter) {
    return this.partnerships.monitoringList(filter);
  }

  /** Daftar pelaku usaha (tanpa cache: akun baru harus langsung terlihat). */
  async accountList(filter: BusinessAccountFilter) {
    const { items, stages } = await this.accounts.searchBusiness(filter, this.correlation);
    const orgs = await this.orgs.summariesByOwner(items.map((i) => i.userId));
    const counts = await this.partnerships.countsByOrgs([...orgs.values()].map((o) => o.id));
    return {
      stages,
      items: items.map((i) => {
        const org = orgs.get(i.userId) ?? null;
        return {
          ...i,
          stage: this.orgs.stageOf(org),
          org,
          partnerships: (org && counts.get(org.id)) || { total: 0, active: 0, completed: 0 },
        };
      }),
    };
  }

  /** Detail satu pelaku usaha: profil, produk, kebutuhan, hitungan proposal, kemitraan, riwayat. */
  async accountDetail(userId: string) {
    const [account, org] = await Promise.all([
      this.accounts.findBusiness(userId),
      this.orgs.findByOwner(userId).then((o) => o ?? null),
    ]);
    const userTimeline = this.audit.listForEntities("user", [userId]);
    const base = { ...account, stage: this.orgs.stageOf(org), org };
    if (!org) {
      return {
        ...base,
        products: [],
        needs: [],
        partnerships: [],
        proposals: [],
        timeline: await userTimeline,
      };
    }
    const [products, needs, partnerships, proposals, orgEvents, userEvents] = await Promise.all([
      this.products.listForReview(org.id),
      this.needs.list(org.id),
      this.partnerships.listForOrg(org.id),
      this.proposals.countsForOrg(org.id),
      this.audit.listForEntities("organization", [org.id]),
      userTimeline,
    ]);
    const timeline = [...orgEvents, ...userEvents].sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
    );
    return { ...base, products, needs, partnerships, proposals, timeline };
  }

  /** F21: keputusan tetap milik modul organization; cache agregat dibuang setelahnya. */
  async setVerified(actor: AuditActor, input: VerifyInput) {
    const res = await this.orgs.setVerified(
      actor,
      input.orgId,
      input.verified,
      input.note || undefined
    );
    this.cache.clear();
    return res;
  }

  async setAccountStatus(actor: AuditActor, userId: string, status: "enabled" | "disabled") {
    const res = await this.accounts.setStatus(actor, userId, status);
    this.cache.clear();
    return res;
  }

  remind(actor: AuditActor, partnershipId: string, message: string) {
    return this.partnershipCommands.sendReminder(actor, partnershipId, message);
  }

  /** Statistik ringkas halaman landing; dihitung dari data, bukan angka tetap. */
  publicStats() {
    return this.cache.get("public", async () => {
      const [orgs, partnerships] = await Promise.all([
        this.directory.publicCounts(),
        this.partnerships.publicCounts(),
      ]);
      return { umkm: orgs.umkm, mitra: orgs.mitra, ...partnerships };
    });
  }
}
