/**
 * State machine kemitraan & proposal (FR-17.2, FR-24.1, FR-30.1).
 * Satu-satunya sumber aturan perpindahan status; semua mutasi memanggil assertTransition.
 * Murni (tanpa I/O) agar bisa diuji unit.
 */
import type { PartnershipStatus, ProposalStatus } from "../../shared/domain.js";

export const PARTNERSHIP_TRANSITIONS: Record<PartnershipStatus, readonly PartnershipStatus[]> = {
  drafting: ["awaiting_approval", "cancelled"],
  // Revisi kesepakatan tetap di awaiting_approval (versi naik); dua persetujuan -> ongoing.
  awaiting_approval: ["awaiting_approval", "ongoing", "cancelled"],
  ongoing: ["completion_requested"],
  // Pihak lain menolak klaim selesai -> kembali berjalan.
  completion_requested: ["completed", "ongoing"],
  completed: [],
  cancelled: [],
};

export const PROPOSAL_TRANSITIONS: Record<ProposalStatus, readonly ProposalStatus[]> = {
  pending: ["accepted", "rejected", "withdrawn"],
  accepted: [],
  rejected: [],
  withdrawn: [],
};

export class TransitionError extends Error {
  constructor(
    readonly from: string,
    readonly to: string
  ) {
    super(`Perpindahan status dari "${from}" ke "${to}" tidak diizinkan.`);
    this.name = "TransitionError";
  }
}

export function canTransition(from: PartnershipStatus, to: PartnershipStatus): boolean {
  return PARTNERSHIP_TRANSITIONS[from].includes(to);
}

export function assertTransition(from: PartnershipStatus, to: PartnershipStatus): void {
  if (!canTransition(from, to)) throw new TransitionError(from, to);
}

export function assertProposalTransition(from: ProposalStatus, to: ProposalStatus): void {
  if (!PROPOSAL_TRANSITIONS[from].includes(to)) throw new TransitionError(from, to);
}

/**
 * Kesepakatan sah hanya jika persetujuan versi terkini berasal dari kedua pihak kemitraan.
 */
export function isAgreementFullyApproved(
  approvals: readonly { orgId: string; version: number }[],
  currentVersion: number,
  parties: { umkmOrgId: string; mitraOrgId: string }
): boolean {
  if (currentVersion < 1) return false;
  const orgs = new Set(approvals.filter((a) => a.version === currentVersion).map((a) => a.orgId));
  return orgs.has(parties.umkmOrgId) && orgs.has(parties.mitraOrgId);
}

/** Pihak yang meminta penyelesaian tidak boleh menyetujui permintaannya sendiri. */
export function canApproveCompletion(requestedByOrgId: string | null, actorOrgId: string): boolean {
  return requestedByOrgId !== null && requestedByOrgId !== actorOrgId;
}

export function isStalled(lastActivityAt: Date, now: Date, days: number): boolean {
  return now.getTime() - lastActivityAt.getTime() > days * 24 * 60 * 60 * 1000;
}
