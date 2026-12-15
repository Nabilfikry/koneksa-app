import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertTransition,
  canApproveCompletion,
  canTransition,
  isAgreementFullyApproved,
  isStalled,
} from "../src/modules/partnership/partnership.state.js";
import { assertProposalTransition } from "../src/modules/proposal/proposal.state.js";
import { PARTNERSHIP_STATUSES } from "../src/shared/domain.js";
import { TransitionError } from "../src/shared/errors.js";

const parties = { umkmOrgId: "umkm", mitraOrgId: "mitra" };

describe("State machine kemitraan (FR-17.2)", () => {
  it("mengizinkan alur drafting -> completed", () => {
    assert.doesNotThrow(() => assertTransition("drafting", "awaiting_approval"));
    assert.doesNotThrow(() => assertTransition("awaiting_approval", "ongoing"));
    assert.doesNotThrow(() => assertTransition("ongoing", "completion_requested"));
    assert.doesNotThrow(() => assertTransition("completion_requested", "completed"));
  });

  it("cancelled hanya dari drafting atau awaiting_approval", () => {
    assert.equal(canTransition("drafting", "cancelled"), true);
    assert.equal(canTransition("awaiting_approval", "cancelled"), true);
    assert.equal(canTransition("ongoing", "cancelled"), false);
    assert.equal(canTransition("completion_requested", "cancelled"), false);
  });

  it("tidak bisa melompat dari drafting ke ongoing", () => {
    assert.throws(() => assertTransition("drafting", "ongoing"), TransitionError);
  });

  it("status akhir terkunci", () => {
    for (const to of PARTNERSHIP_STATUSES) {
      assert.equal(canTransition("completed", to), false);
      assert.equal(canTransition("cancelled", to), false);
    }
  });

  it("penolakan klaim selesai kembali ke ongoing", () => {
    assert.equal(canTransition("completion_requested", "ongoing"), true);
  });
});

describe("State machine proposal (FR-12.2)", () => {
  it("hanya pending yang bisa direspons atau ditarik", () => {
    assert.doesNotThrow(() => assertProposalTransition("pending", "accepted"));
    assert.doesNotThrow(() => assertProposalTransition("pending", "withdrawn"));
    assert.throws(() => assertProposalTransition("accepted", "rejected"), TransitionError);
    assert.throws(() => assertProposalTransition("rejected", "accepted"), TransitionError);
  });
});

describe("Persetujuan dua pihak (FR-24.1)", () => {
  it("butuh kedua organisasi pada versi terkini", () => {
    assert.equal(isAgreementFullyApproved([{ orgId: "umkm", version: 1 }], 1, parties), false);
    assert.equal(
      isAgreementFullyApproved(
        [
          { orgId: "umkm", version: 1 },
          { orgId: "mitra", version: 1 },
        ],
        1,
        parties
      ),
      true
    );
  });

  it("persetujuan versi lama tidak berlaku setelah revisi", () => {
    assert.equal(
      isAgreementFullyApproved(
        [
          { orgId: "umkm", version: 1 },
          { orgId: "mitra", version: 1 },
          { orgId: "umkm", version: 2 },
        ],
        2,
        parties
      ),
      false
    );
  });

  it("persetujuan organisasi luar tidak dihitung", () => {
    assert.equal(
      isAgreementFullyApproved(
        [
          { orgId: "umkm", version: 1 },
          { orgId: "lain", version: 1 },
        ],
        1,
        parties
      ),
      false
    );
  });

  it("versi 0 tidak pernah sah", () => {
    assert.equal(isAgreementFullyApproved([], 0, parties), false);
  });
});

describe("Konfirmasi selesai (FR-30.1)", () => {
  it("peminta tidak bisa menyetujui sendiri", () => {
    assert.equal(canApproveCompletion("umkm", "umkm"), false);
    assert.equal(canApproveCompletion("umkm", "mitra"), true);
    assert.equal(canApproveCompletion(null, "mitra"), false);
  });
});

describe("Indikator kemitraan macet", () => {
  it("macet setelah lebih dari N hari tanpa aktivitas", () => {
    const now = new Date("2026-11-28T00:00:00Z");
    assert.equal(isStalled(new Date("2026-11-10T00:00:00Z"), now, 14), true);
    assert.equal(isStalled(new Date("2026-11-20T00:00:00Z"), now, 14), false);
  });
});
