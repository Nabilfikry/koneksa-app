// Konstanta domain diambil dari paket `server` (satu sumber kebenaran), ditambah
// pemetaan tampilan (warna badge) khusus web.
import {
  type AccountStage,
  PARTNERSHIP_STATUS_LABEL,
  PROPOSAL_STATUS_LABEL,
  type PartnershipStatus,
  type ProposalStatus,
} from "server/contract";

export * from "server/contract";

export type Tone = "primary" | "secondary" | "success" | "warning" | "error" | "info" | "neutral";

export const PARTNERSHIP_TONE: Record<PartnershipStatus, Tone> = {
  drafting: "info",
  awaiting_approval: "warning",
  ongoing: "primary",
  completion_requested: "secondary",
  completed: "success",
  cancelled: "neutral",
};

export const PROPOSAL_TONE: Record<ProposalStatus, Tone> = {
  pending: "warning",
  accepted: "success",
  rejected: "error",
  withdrawn: "neutral",
};

export function partnershipLabel(s: PartnershipStatus) {
  return PARTNERSHIP_STATUS_LABEL[s];
}
export function proposalLabel(s: ProposalStatus) {
  return PROPOSAL_STATUS_LABEL[s];
}

/** Warna chart per status kemitraan (sesuai token MaterialM). */
export const PARTNERSHIP_CHART_COLOR: Record<PartnershipStatus, string> = {
  drafting: "var(--info)",
  awaiting_approval: "var(--warning)",
  ongoing: "var(--primary)",
  completion_requested: "var(--secondary)",
  completed: "var(--success)",
  cancelled: "var(--subtle)",
};

export const ACCOUNT_STAGE_TONE: Record<AccountStage, Tone> = {
  registered: "neutral",
  onboarded: "warning",
  published: "info",
  verified: "success",
};
