/** State machine proposal (FR-12.2). Murni (tanpa I/O) agar bisa diuji unit. */
import type { ProposalStatus } from "../../shared/domain.js";
import { TransitionError } from "../../shared/errors.js";

export const PROPOSAL_TRANSITIONS: Record<ProposalStatus, readonly ProposalStatus[]> = {
  pending: ["accepted", "rejected", "withdrawn"],
  accepted: [],
  rejected: [],
  withdrawn: [],
};

export function assertProposalTransition(from: ProposalStatus, to: ProposalStatus): void {
  if (!PROPOSAL_TRANSITIONS[from].includes(to)) throw new TransitionError(from, to);
}
