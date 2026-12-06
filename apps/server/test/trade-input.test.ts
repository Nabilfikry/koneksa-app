import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { needInput, productInput } from "../src/modules/organization/organization.schema.js";
import { sendProposalInput } from "../src/modules/proposal/proposal.service.js";

const base = { name: "Keripik Tempe", priceIdr: 18000, unit: "bungkus", description: "" };

describe("validasi data niaga produk, kebutuhan, dan proposal", () => {
  it("produk lama tanpa data niaga tetap valid dan bernilai null", () => {
    const r = productInput.parse(base);
    assert.equal(r.minOrderQty, null);
    assert.equal(r.wholesalePriceIdr, null);
    assert.equal(r.leadTimeDays, null);
  });

  it("menolak harga grosir di atas harga eceran dan MOQ tak masuk akal", () => {
    assert.equal(productInput.safeParse({ ...base, wholesalePriceIdr: 20000 }).success, false);
    assert.equal(productInput.safeParse({ ...base, minOrderQty: 0 }).success, false);
    assert.equal(productInput.safeParse({ ...base, leadTimeDays: -1 }).success, false);
    assert.equal(
      productInput.safeParse({
        ...base,
        minOrderQty: 50,
        wholesalePriceIdr: 14000,
        leadTimeDays: 0,
      }).success,
      true
    );
  });

  it("kebutuhan: rincian opsional dan format tanggal dijaga", () => {
    const need = {
      type: "distribusi",
      title: "Distributor Jabodetabek",
      description: "Mencari mitra",
    };
    assert.equal(needInput.parse(need).deadline, null);
    assert.equal(needInput.safeParse({ ...need, deadline: "besok" }).success, false);
    assert.equal(
      needInput.parse({ ...need, deadline: "2027-01-31", region: "Jabodetabek" }).region,
      "Jabodetabek"
    );
  });

  it("proposal: durasi dibatasi 1–60 bulan", () => {
    const p = {
      receiverOrgId: "00000000-0000-4000-8000-000000000001",
      type: "distribusi",
      title: "Distribusi minimarket",
      message: "Kami ingin bekerja sama untuk distribusi.",
    };
    assert.equal(sendProposalInput.safeParse({ ...p, durationMonths: 6 }).success, true);
    assert.equal(sendProposalInput.safeParse({ ...p, durationMonths: 0 }).success, false);
    assert.equal(sendProposalInput.safeParse({ ...p, durationMonths: 61 }).success, false);
    assert.equal(sendProposalInput.safeParse({ ...p, targetStart: "01-02-2027" }).success, false);
  });
});
