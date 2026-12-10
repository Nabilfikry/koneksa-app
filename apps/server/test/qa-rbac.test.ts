/**
 * QA multirole (otorisasi di level API/tRPC) — NON-DESTRUKTIF.
 *
 * Memakai akun seed (umkm/mitra/pemda/admin + akun UMKM/Mitra lain sebagai pihak ketiga)
 * pada database yang ditunjuk DATABASE_URL (Neon dev). Tidak ada data yang dibuat atau
 * diubah: aksi lintas peran/lintas pemilik hanya dipanggil untuk memastikan DITOLAK.
 *
 * Jalankan:  QA_RBAC=1 NODE_ENV=test bun test dist/test/qa-rbac.test.js
 * Dilewati secara default agar CI tidak menyentuh database bersama.
 */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createTRPCClient, httpBatchLink, TRPCClientError } from "@trpc/client";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import superjson from "superjson";
import { createNestApp } from "../src/app.bootstrap.js";
import type { AppRouter } from "../src/index.js";

const PASSWORD = "Koneksa123!";
const ORIGIN = "http://localhost:3000";
const FAKE = "00000000-0000-4000-8000-000000000000";
type Client = ReturnType<typeof createTRPCClient<AppRouter>>;

const code = (err: unknown) => (err instanceof TRPCClientError ? err.data?.code : "NON_TRPC");
async function codeOf(fn: () => Promise<unknown>): Promise<string> {
  try {
    await fn();
    return "OK";
  } catch (err) {
    return code(err);
  }
}
/** Tolak = tidak sukses dan bukan 5xx (server error pada endpoint terlarang tetap bug). */
const REJECTED = new Set(["UNAUTHORIZED", "FORBIDDEN", "NOT_FOUND", "PRECONDITION_FAILED"]);

describe("QA RBAC multirole (API)", { skip: process.env.QA_RBAC !== "1", timeout: 120_000 }, () => {
  let app: NestFastifyApplication;
  let baseUrl: string;
  const roles: Record<string, Client> = {};

  function client(cookie = ""): Client {
    return createTRPCClient<AppRouter>({
      links: [
        httpBatchLink({
          url: `${baseUrl}/trpc`,
          transformer: superjson,
          headers: () => (cookie ? { cookie } : {}),
        }),
      ],
    });
  }

  async function login(email: string): Promise<Client> {
    const res = await fetch(`${baseUrl}/api/auth/sign-in/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN },
      body: JSON.stringify({ email, password: PASSWORD }),
    });
    assert.equal(res.status, 200, `login ${email}`);
    const cookie = res.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    return client(cookie);
  }

  before(async () => {
    app = await createNestApp({ logger: false });
    await app.listen(0, "127.0.0.1");
    const address = app.getHttpServer().address();
    baseUrl = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 4003}`;
    roles.guest = client();
    for (const [key, email] of Object.entries({
      umkm: "umkm@koneksa.id",
      umkmB: "batik.cahaya@koneksa.id",
      mitra: "mitra@koneksa.id",
      mitraB: "priangan@koneksa.id",
      pemda: "pemda@koneksa.id",
      admin: "admin@koneksa.id",
    })) {
      roles[key] = await login(email);
    }
  });

  after(async () => {
    await app?.close();
  });

  // ---- 1. Tamu ----
  it("tamu: semua procedure terlindungi menjawab UNAUTHORIZED", async () => {
    const g = roles.guest!;
    const calls: Record<string, () => Promise<unknown>> = {
      "auth.me": () => g.auth.me.query(),
      "organization.mine": () => g.organization.mine.query(),
      "organization.upsertProfile": () =>
        g.organization.upsertProfile.mutate({
          name: "QA",
          category: "Kuliner",
          city: "Kota Bandung",
          description: "tamu tidak boleh membuat profil",
          supportTypes: [],
        } as never),
      "product.list": () => g.product.list.query(),
      "need.list": () => g.need.list.query(),
      "proposal.list": () => g.proposal.list.query(),
      "proposal.pendingCount": () => g.proposal.pendingCount.query(),
      "partnership.list": () => g.partnership.list.query(),
      "partnership.get": () => g.partnership.get.query({ id: FAKE }),
      "partnership.dashboard": () => g.partnership.dashboard.query(),
      "monitoring.summary": () => g.monitoring.summary.query(),
      "monitoring.accounts": () => g.monitoring.accounts.query(),
      "notification.list": () => g.notification.list.query(),
      "notification.markRead": () => g.notification.markRead.mutate({}),
      "media.upload": () => g.media.upload.mutate({ data: "AAAA" }),
      "dev.outbox": () => g.dev.outbox.query(),
    };
    for (const [name, fn] of Object.entries(calls)) {
      assert.equal(await codeOf(fn), "UNAUTHORIZED", name);
    }
  });

  it("tamu: endpoint publik tetap terbuka", async () => {
    const g = roles.guest!;
    assert.equal(await codeOf(() => g.directory.search.query({} as never)), "OK");
    assert.equal(await codeOf(() => g.directory.facets.query()), "OK");
    assert.equal(await codeOf(() => g.monitoring.publicStats.query()), "OK");
  });

  // ---- 2. Vertikal ----
  it("UMKM & Mitra tidak bisa memakai API monitoring Pemda/Admin", async () => {
    for (const who of ["umkm", "mitra"] as const) {
      const c = roles[who]!;
      assert.equal(await codeOf(() => c.monitoring.summary.query()), "FORBIDDEN", who);
      assert.equal(await codeOf(() => c.monitoring.accounts.query()), "FORBIDDEN", who);
      assert.equal(await codeOf(() => c.monitoring.partnerships.query({})), "FORBIDDEN", who);
      assert.equal(
        await codeOf(() => c.monitoring.setVerified.mutate({ orgId: FAKE, verified: true })),
        "FORBIDDEN",
        who
      );
      assert.equal(
        await codeOf(() =>
          c.monitoring.setAccountStatus.mutate({ userId: "x", status: "disabled" })
        ),
        "FORBIDDEN",
        who
      );
      assert.equal(
        await codeOf(() =>
          c.monitoring.remind.mutate({ partnershipId: FAKE, message: "uji pengingat" })
        ),
        "FORBIDDEN",
        who
      );
    }
  });

  it("Pemda tidak bisa memakai fitur milik organisasi (UMKM/Mitra) maupun aksi khusus Admin", async () => {
    const p = roles.pemda!;
    const forbidden = {
      "partnership.list": () => p.partnership.list.query(),
      "partnership.approveAgreement": () =>
        p.partnership.approveAgreement.mutate({ id: FAKE, version: 1 }),
      "partnership.cancel": () => p.partnership.cancel.mutate({ id: FAKE, reason: "uji pemda" }),
      "proposal.list": () => p.proposal.list.query(),
      "proposal.send": () => p.proposal.send.mutate({} as never),
      "product.list": () => p.product.list.query(),
      "need.list": () => p.need.list.query(),
      "organization.upsertProfile": () => p.organization.upsertProfile.mutate({} as never),
      "monitoring.setAccountStatus": () =>
        p.monitoring.setAccountStatus.mutate({ userId: "x", status: "disabled" }),
    };
    for (const [name, fn] of Object.entries(forbidden)) {
      const c = await codeOf(fn);
      assert.ok(c === "FORBIDDEN" || c === "BAD_REQUEST", `${name} -> ${c}`);
      assert.notEqual(c, "OK", name);
    }
    // Pemda & Admin boleh memantau.
    assert.equal(await codeOf(() => p.monitoring.summary.query()), "OK");
    assert.equal(await codeOf(() => roles.admin!.monitoring.summary.query()), "OK");
  });

  it("Mitra tidak bisa memakai fitur khusus UMKM (produk, kebutuhan, cari mitra)", async () => {
    const m = roles.mitra!;
    assert.equal(await codeOf(() => m.product.list.query()), "FORBIDDEN");
    assert.equal(await codeOf(() => m.need.list.query()), "FORBIDDEN");
    assert.equal(await codeOf(() => m.directory.mitra.query({} as never)), "FORBIDDEN");
    assert.equal(
      await codeOf(() =>
        m.product.create.mutate({ name: "QA", priceIdr: 1000, unit: "pcs", description: "" })
      ),
      "FORBIDDEN"
    );
  });

  // ---- 3. Horizontal / IDOR ----
  it(
    "IDOR: pihak ketiga tidak bisa membaca atau memutasi kemitraan & proposal orang lain",
    { timeout: 120_000 },
    async () => {
      const owners = [roles.umkm!, roles.mitra!];
      const outsiders = [roles.umkmB!, roles.mitraB!];
      let checked = 0;
      for (const owner of owners) {
        const parts = await owner.partnership.list.query();
        for (const out of outsiders) {
          const mine = new Set((await out.partnership.list.query()).map((x) => x.id));
          for (const p of parts) {
            if (mine.has(p.id)) continue;
            checked++;
            assert.equal(await codeOf(() => out.partnership.get.query({ id: p.id })), "NOT_FOUND");
            for (const [n, fn] of Object.entries({
              approveAgreement: () =>
                out.partnership.approveAgreement.mutate({ id: p.id, version: 1 }),
              addProgress: () =>
                out.partnership.addProgress.mutate({
                  partnershipId: p.id,
                  title: "QA IDOR",
                  note: "tidak boleh tersimpan",
                  progressPct: 10,
                }),
              cancel: () => out.partnership.cancel.mutate({ id: p.id, reason: "qa idor uji" }),
              approveCompletion: () => out.partnership.approveCompletion.mutate({ id: p.id }),
            })) {
              const c = await codeOf(fn);
              assert.ok(REJECTED.has(c) || c === "CONFLICT", `${n} oleh pihak ketiga -> ${c}`);
              assert.notEqual(c, "OK", n);
              assert.notEqual(c, "INTERNAL_SERVER_ERROR", n);
            }
          }
        }
        const props = await owner.proposal.list.query();
        for (const out of outsiders) {
          const mine = new Set((await out.proposal.list.query()).map((x) => x.id));
          for (const pr of props) {
            if (mine.has(pr.id)) continue;
            checked++;
            assert.equal(await codeOf(() => out.proposal.get.query({ id: pr.id })), "NOT_FOUND");
            assert.notEqual(await codeOf(() => out.proposal.withdraw.mutate({ id: pr.id })), "OK");
            assert.notEqual(
              await codeOf(() => out.proposal.respond.mutate({ id: pr.id, decision: "accepted" })),
              "OK"
            );
          }
        }
      }
      assert.ok(checked > 0, "seed harus punya data kemitraan/proposal untuk diuji");
    }
  );

  it("IDOR: notifikasi milik orang lain tidak ikut tertandai & daftar tidak bocor", async () => {
    const a = await roles.umkm!.notification.list.query({ limit: 50 });
    const b = await roles.umkmB!.notification.list.query({ limit: 50 });
    const idsA = new Set(a.map((n) => n.id));
    assert.ok(
      b.every((n) => !idsA.has(n.id)),
      "daftar notifikasi bocor antar akun"
    );
    const before = await roles.umkm!.notification.unreadCount.query();
    await roles.umkmB!.notification.markRead.mutate({ ids: a.map((n) => n.id).slice(0, 50) });
    assert.equal(await roles.umkm!.notification.unreadCount.query(), before);
  });

  it("outbox dev hanya mengembalikan email milik akun yang login", async () => {
    const rows = (await roles.umkmB!.dev.outbox.query()) as Array<{ to: string }>;
    assert.ok(rows.every((r) => r.to === "batik.cahaya@koneksa.id"));
  });

  // ---- 4. Mass assignment & registrasi ----
  it("registrasi publik dengan role istimewa ditolak dan update-user tidak mengubah role", async () => {
    for (const role of ["admin", "pemda"]) {
      const res = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: ORIGIN },
        body: JSON.stringify({
          name: "QA Escalate",
          email: `qa-escalate-${role}@koneksa.test`,
          password: PASSWORD,
          role,
        }),
      });
      assert.equal(res.status, 400, role);
    }
    // update-user dengan field terlindungi: role harus tetap.
    const res = await fetch(`${baseUrl}/api/auth/sign-in/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN },
      body: JSON.stringify({ email: "umkm@koneksa.id", password: PASSWORD }),
    });
    const cookie = res.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    await fetch(`${baseUrl}/api/auth/update-user`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN, cookie },
      body: JSON.stringify({ role: "admin", accountStatus: "enabled", emailVerified: true }),
    });
    const me = await client(cookie).auth.me.query();
    assert.equal(me.role, "umkm");
  });

  // ---- 5. Validasi input ----
  it("input tidak valid ditolak sebagai BAD_REQUEST, bukan 500", async () => {
    const u = roles.umkm!;
    assert.equal(await codeOf(() => u.partnership.get.query({ id: "bukan-uuid" })), "BAD_REQUEST");
    assert.equal(await codeOf(() => u.proposal.get.query({ id: "' OR 1=1 --" })), "BAD_REQUEST");
    assert.equal(
      await codeOf(() => roles.pemda!.monitoring.account.query({ userId: "' OR 1=1 --" })),
      "NOT_FOUND"
    );
  });

  // ---- 6. Konektivitas lintas peran: kirim -> terlihat penerima -> respons -> terlihat pengirim ----
  it(
    "proposal UMKM -> Mitra tersambung ke inbox, notifikasi, dan status; tidak bocor ke pihak lain",
    {
      timeout: 120_000,
    },
    async () => {
      const sender = roles.umkmB!;
      const receiver = roles.mitraB!;
      const bystanderU = roles.umkm!;
      const bystanderM = roles.mitra!;
      const recvOrg = await receiver.organization.mine.query();
      assert.ok(recvOrg, "Mitra penerima harus punya organisasi");
      const title = `QA konektivitas ${Date.now()}`;

      const pendingBefore = await receiver.proposal.pendingCount.query();
      const notifBefore = await receiver.notification.unreadCount.query();

      const sent = await sender.proposal.send.mutate({
        receiverOrgId: recvOrg.id,
        type: "distribusi",
        title,
        message: "Pesan uji konektivitas lintas peran. Abaikan, akan ditolak otomatis.",
      });

      // Duplikat pada pihak & kebutuhan yang sama ditolak (idempoten).
      assert.equal(
        await codeOf(() =>
          sender.proposal.send.mutate({
            receiverOrgId: recvOrg.id,
            type: "distribusi",
            title: `${title} dobel`,
            message: "Pesan duplikat yang harus ditolak oleh server.",
          })
        ),
        "CONFLICT"
      );

      // Penerima melihatnya di inbox + badge + notifikasi; pihak lain tidak.
      const inbox = await receiver.proposal.list.query({ box: "inbox" });
      assert.ok(
        inbox.some((p) => p.id === sent.id),
        "proposal tampil di inbox penerima"
      );
      assert.equal(await receiver.proposal.pendingCount.query(), pendingBefore + 1);
      assert.equal(await receiver.notification.unreadCount.query(), notifBefore + 1);
      for (const other of [bystanderU, bystanderM]) {
        assert.equal(await codeOf(() => other.proposal.get.query({ id: sent.id })), "NOT_FOUND");
      }
      assert.equal(
        await codeOf(() => roles.pemda!.proposal.get.query({ id: sent.id })),
        "FORBIDDEN"
      );

      // Pengirim tidak boleh merespons proposalnya sendiri.
      assert.equal(
        await codeOf(() => sender.proposal.respond.mutate({ id: sent.id, decision: "accepted" })),
        "FORBIDDEN"
      );
      // Penerima tidak boleh menarik proposal milik pengirim.
      assert.notEqual(await codeOf(() => receiver.proposal.withdraw.mutate({ id: sent.id })), "OK");

      // Penerima menolak -> pengirim melihat status baru; aksi ulang ditolak.
      await receiver.proposal.respond.mutate({ id: sent.id, decision: "rejected", note: "uji QA" });
      const seen = await sender.proposal.get.query({ id: sent.id });
      assert.equal(seen.status, "rejected");
      assert.equal(await receiver.proposal.pendingCount.query(), pendingBefore);
      assert.equal(
        await codeOf(() => receiver.proposal.respond.mutate({ id: sent.id, decision: "accepted" })),
        "CONFLICT"
      );
      assert.equal(
        await codeOf(() => sender.proposal.withdraw.mutate({ id: sent.id })),
        "CONFLICT"
      );
    }
  );
});
