/**
 * Integrasi dengan PostgreSQL sungguhan (CI: postgres:17). Dilewati jika TEST_DATABASE_URL
 * tidak menunjuk ke database lokal, agar tidak pernah menyentuh database Neon bersama.
 * Mencakup: registrasi + RBAC (FR-01), onboarding (FR-04/16), proposal -> kemitraan ->
 * kesepakatan dua pihak -> progres -> selesai (FR-12, FR-17, FR-24, FR-25, FR-30).
 */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTRPCClient, httpBatchLink, TRPCClientError } from "@trpc/client";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import superjson from "superjson";
import { createNestApp } from "../src/app.bootstrap.js";
import { DbService } from "../src/db/db.service.js";
import { mediaFiles, users } from "../src/db/schema/index.js";
import { MailService } from "../src/modules/mail/mail.service.js";
import type { AppRouter } from "../src/contract.js";
import { png } from "./support/png.js";

const dbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL || "";
const isLocalTestDb =
  dbUrl.includes("localhost") || dbUrl.includes("127.0.0.1") || dbUrl.includes("@postgres:");
const here = path.dirname(fileURLToPath(import.meta.url));
// test dikompilasi ke dist/test; folder migrasi ada di apps/server/drizzle.
const migrationsFolder = path.resolve(here, "../../drizzle");

const isCode = (code: string) => (err: unknown) =>
  err instanceof TRPCClientError && err.data?.code === code;

describe("Integrasi alur inti KONEKSA (PostgreSQL)", { skip: !isLocalTestDb }, () => {
  let app: NestFastifyApplication;
  let baseUrl: string;

  before(async () => {
    process.env.NODE_ENV = "test";
    const sql = postgres(dbUrl, { max: 1, onnotice: () => {} });
    await sql.unsafe(
      "DROP SCHEMA IF EXISTS public CASCADE; DROP SCHEMA IF EXISTS drizzle CASCADE; CREATE SCHEMA public;"
    );
    await migrate(drizzle(sql), { migrationsFolder });
    await sql.end();

    app = await createNestApp({ logger: false });
    await app.listen(0, "127.0.0.1");
    const address = app.getHttpServer().address();
    const port = typeof address === "object" && address ? address.port : 4002;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await app?.close();
  });

  async function signUp(email: string, role: string) {
    const res = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      body: JSON.stringify({ name: email.split("@")[0], email, password: "Password123!", role }),
    });
    return res;
  }

  function client(cookie: string) {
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

  async function userWithCookie(email: string, role: "umkm" | "mitra") {
    const res = await signUp(email, role);
    assert.equal(res.status, 200);
    const cookie = res.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    // Seolah tautan verifikasi sudah dibuka.
    await app
      .get(DbService)
      .db.update(users)
      .set({ emailVerified: true })
      .where(eq(users.email, email));
    return client(cookie);
  }

  it("menolak registrasi publik dengan role istimewa (FR-01.1)", async () => {
    const res = await signUp("escalate@koneksa.test", "admin");
    assert.equal(res.status, 400);
    const res2 = await signUp("escalate2@koneksa.test", "pemda");
    assert.equal(res2.status, 400);
  });

  it("memverifikasi akun lewat tautan di email (FR-01.1)", async () => {
    const email = "verifikasi@koneksa.test";
    assert.equal((await signUp(email, "umkm")).status, 200);
    const isVerified = async () => {
      const [row] = await app
        .get(DbService)
        .db.select({ verified: users.emailVerified })
        .from(users)
        .where(eq(users.email, email));
      return row?.verified;
    };
    assert.equal(await isVerified(), false);

    const link = app.get(MailService).listOutbox(email)[0]?.link;
    assert.ok(link, "email verifikasi terkirim saat daftar");
    // Tautan mengarah ke origin web; di pengujian langsung diarahkan ke server.
    const { pathname, search } = new URL(link);

    const invalid = await fetch(
      `${baseUrl}/api/auth/verify-email?token=rusak&callbackURL=%2Fverifikasi-email`,
      { redirect: "manual" }
    );
    assert.match(invalid.headers.get("location") ?? "", /verifikasi-email\?error=INVALID_TOKEN/);
    assert.equal(await isVerified(), false);

    const res = await fetch(`${baseUrl}${pathname}${search}`, { redirect: "manual" });
    assert.equal(res.status, 302);
    assert.ok(res.headers.getSetCookie().some((c) => c.includes("session_token")));
    assert.equal(await isVerified(), true);
  });

  it("mengatur ulang password lewat tautan di email (FR-02.2)", async () => {
    const email = "reset@koneksa.test";
    const post = (path: string, body: object, cookie = "") =>
      fetch(`${baseUrl}/api/auth/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "http://localhost:3000", cookie },
        body: JSON.stringify(body),
      });
    const redirectTo = "http://localhost:3000/reset-password";
    const signedUp = await signUp(email, "umkm");
    const oldCookie = signedUp.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    assert.ok(await client(oldCookie).auth.me.query());

    // Email tak terdaftar mendapat respons yang sama dan tidak dikirimi apa pun.
    const mail = app.get(MailService);
    const unknown = await post("request-password-reset", { email: "x@koneksa.test", redirectTo });
    const known = await post("request-password-reset", { email, redirectTo });
    assert.equal(known.status, 200);
    assert.deepEqual(await known.json(), await unknown.json());
    assert.equal(mail.listOutbox("x@koneksa.test").length, 0);

    const sent = mail.listOutbox(email)[0];
    assert.match(sent?.subject ?? "", /Atur ulang password/);
    const { origin, pathname, search } = new URL(sent?.link ?? "");
    assert.equal(origin, "http://localhost:3000");
    const opened = await fetch(`${baseUrl}${pathname}${search}`, { redirect: "manual" });
    const target = new URL(opened.headers.get("location") ?? "");
    assert.equal(target.pathname, "/reset-password");
    const token = target.searchParams.get("token");
    assert.ok(token);

    const newPassword = "PasswordBaru123!";
    assert.equal((await post("reset-password", { newPassword, token })).status, 200);
    // Token sekali pakai, sesi lama dicabut, dan hanya password baru yang berlaku.
    assert.equal((await post("reset-password", { newPassword, token })).status, 400);
    await assert.rejects(() => client(oldCookie).auth.me.query(), isCode("UNAUTHORIZED"));
    assert.equal((await post("sign-in/email", { email, password: "Password123!" })).status, 401);
    assert.equal((await post("sign-in/email", { email, password: newPassword })).status, 200);
  });

  it("menjalankan siklus kemitraan lengkap dengan persetujuan dua pihak", async () => {
    const umkm = await userWithCookie("umkm@koneksa.test", "umkm");
    const mitra = await userWithCookie("mitra@koneksa.test", "mitra");

    // RBAC: UMKM tidak bisa membuka monitoring Pemda.
    await assert.rejects(() => umkm.monitoring.summary.query(), isCode("FORBIDDEN"));
    // Sebelum onboarding, fitur organisasi terkunci.
    await assert.rejects(() => umkm.product.list.query(), isCode("PRECONDITION_FAILED"));

    const umkmOrg = await umkm.organization.upsertProfile.mutate({
      name: "Keripik Uji",
      category: "Kuliner",
      city: "Kota Bandung",
      description: "Keripik tempe renyah untuk pengujian integrasi.",
      supportTypes: [],
    });
    await umkm.product.create.mutate({
      name: "Keripik 200 g",
      priceIdr: 18000,
      unit: "bungkus",
      description: "",
    });
    const need = await umkm.need.create.mutate({
      type: "distribusi",
      title: "Distributor minimarket",
      description: "Mencari distributor ke minimarket.",
    });
    await umkm.organization.setPublished.mutate({ published: true });

    await mitra.organization.upsertProfile.mutate({
      name: "Distributor Uji",
      category: "Lainnya",
      city: "Kota Bandung",
      description: "Distributor FMCG untuk pengujian integrasi.",
      partnerKind: "distributor",
      supportTypes: ["distribusi"],
    });
    await mitra.organization.setPublished.mutate({ published: true });

    // Mitra hanya boleh membuat produk? Tidak: produk khusus UMKM.
    await assert.rejects(
      () =>
        mitra.product.create.mutate({
          name: "X produk",
          priceIdr: 1,
          unit: "pcs",
          description: "",
        }),
      isCode("FORBIDDEN")
    );

    // Direktori publik memuat UMKM terpublikasi dengan filter kebutuhan (FR-10, FR-23.2).
    const anon = client("");
    const dir = await anon.directory.search.query({ needType: "distribusi" });
    assert.equal(dir.total, 1);
    assert.equal(dir.items[0]!.id, umkmOrg.id);
    assert.equal("contactPhone" in dir.items[0]!, false);

    const proposal = await mitra.proposal.send.mutate({
      receiverOrgId: umkmOrg.id,
      needId: need.id,
      type: "distribusi",
      title: "Distribusi ke 60 gerai",
      message: "Kami ingin mendistribusikan produk Anda ke 60 gerai minimarket.",
    });
    // Duplikat pending ditolak.
    await assert.rejects(
      () =>
        mitra.proposal.send.mutate({
          receiverOrgId: umkmOrg.id,
          needId: need.id,
          type: "distribusi",
          title: "Distribusi ke 60 gerai",
          message: "Kami ingin mendistribusikan produk Anda ke 60 gerai minimarket.",
        }),
      isCode("CONFLICT")
    );
    // Pengirim tidak bisa merespons proposalnya sendiri (FR-12.2).
    await assert.rejects(
      () => mitra.proposal.respond.mutate({ id: proposal.id, decision: "accepted" }),
      isCode("FORBIDDEN")
    );
    const accepted = await umkm.proposal.respond.mutate({ id: proposal.id, decision: "accepted" });
    assert.ok(accepted.partnershipId);
    const pid = accepted.partnershipId!;

    // Progres tidak bisa dicatat sebelum berjalan.
    await assert.rejects(
      () =>
        umkm.partnership.addProgress.mutate({
          partnershipId: pid,
          title: "Kirim",
          note: "Kirim awal",
          progressPct: 10,
        }),
      isCode("CONFLICT")
    );

    const v1 = await mitra.partnership.proposeAgreement.mutate({
      partnershipId: pid,
      summary: "Distribusi ke 60 gerai minimarket.",
      scope: "Bekasi dan Depok, beli putus.",
      targets: "1.000 bungkus/minggu",
      startDate: "2026-12-01",
      endDate: "2027-05-31",
    });
    assert.equal(v1.version, 1);
    // Revisi dari UMKM -> versi 2; persetujuan Mitra di versi 1 tidak berlaku lagi.
    const v2 = await umkm.partnership.proposeAgreement.mutate({
      partnershipId: pid,
      summary: "Distribusi ke 60 gerai, tempo 30 hari.",
      scope: "Bekasi dan Depok, beli putus.",
      targets: "1.000 bungkus/minggu",
      startDate: "2026-12-01",
      endDate: "2027-05-31",
    });
    assert.equal(v2.version, 2);
    await assert.rejects(
      () => mitra.partnership.approveAgreement.mutate({ id: pid, version: 1 }),
      isCode("CONFLICT")
    );
    const approved = await mitra.partnership.approveAgreement.mutate({ id: pid, version: 2 });
    assert.equal(approved.status, "ongoing");

    await umkm.partnership.addProgress.mutate({
      partnershipId: pid,
      title: "Kirim perdana",
      note: "1.000 bungkus terkirim",
      progressPct: 30,
    });
    await umkm.partnership.requestCompletion.mutate({
      partnershipId: pid,
      summary: "Target distribusi tercapai.",
      realization: "60 gerai aktif.",
      declaredValueIdr: 50_000_000,
    });
    // Peminta tidak bisa menyetujui sendiri.
    await assert.rejects(
      () => umkm.partnership.approveCompletion.mutate({ id: pid }),
      isCode("FORBIDDEN")
    );
    await mitra.partnership.approveCompletion.mutate({ id: pid });

    const detail = await umkm.partnership.get.query({ id: pid });
    assert.equal(detail.status, "completed");
    assert.equal(detail.versions.length, 2);
    assert.ok(detail.timeline.length >= 6);

    // Pihak luar tidak bisa membaca kemitraan.
    const other = await userWithCookie("lain@koneksa.test", "umkm");
    await other.organization.upsertProfile.mutate({
      name: "UMKM Lain",
      category: "Kriya",
      city: "Kota Cimahi",
      description: "UMKM lain yang bukan pihak kemitraan.",
      supportTypes: [],
    });
    await assert.rejects(() => other.partnership.get.query({ id: pid }), isCode("NOT_FOUND"));
  });

  /** Akun staf dibuat lewat registrasi lalu dinaikkan role-nya langsung di DB (seperti seed). */
  async function staffWithCookie(email: string, role: "pemda" | "admin") {
    const res = await signUp(email, "umkm");
    assert.equal(res.status, 200);
    await app
      .get(DbService)
      .db.update(users)
      .set({ role, emailVerified: true })
      .where(eq(users.email, email));
    return client(
      res.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; ")
    );
  }

  const kinds = async (c: ReturnType<typeof client>) =>
    (await c.notification.list.query({ limit: 50 })).map((n) => n.kind);

  it("menghubungkan UMKM, Mitra, dan Pemda end-to-end (notifikasi, monitoring, verifikasi)", async () => {
    const pemda = await staffWithCookie("x-pemda@koneksa.test", "pemda");
    const admin = await staffWithCookie("x-admin@koneksa.test", "admin");

    // Registrasi baru langsung masuk monitoring Pemda, sebelum onboarding.
    const umkm = await userWithCookie("x-umkm@koneksa.test", "umkm");
    const umkmUserId = (await umkm.auth.me.query()).id;
    assert.ok((await kinds(pemda)).includes("account_registered"));
    const registered = await pemda.monitoring.accounts.query({ stage: "registered" });
    assert.ok(registered.items.some((a) => a.userId === umkmUserId));
    assert.equal((await pemda.monitoring.summary.query()).accounts.newLast7Days >= 1, true);

    const umkmOrg = await umkm.organization.upsertProfile.mutate({
      name: "Batik Integrasi",
      category: "Fesyen",
      city: "Kota Bandung",
      description: "Batik tulis untuk pengujian integrasi lintas role.",
      supportTypes: [],
    });
    await umkm.product.create.mutate({
      name: "Kain batik",
      priceIdr: 250000,
      unit: "lembar",
      description: "",
    });
    await umkm.organization.setPublished.mutate({ published: true });
    const pemdaKinds = await kinds(pemda);
    assert.ok(pemdaKinds.includes("org_onboarded"));
    assert.ok(pemdaKinds.includes("org_published"));
    const published = await pemda.monitoring.accounts.query({ stage: "published" });
    assert.ok(published.items.some((a) => a.userId === umkmUserId));

    // Verifikasi oleh Pemda -> notifikasi ke UMKM & badge di direktori.
    await assert.rejects(
      () => umkm.monitoring.setVerified.mutate({ orgId: umkmOrg.id, verified: true }),
      isCode("FORBIDDEN")
    );
    await pemda.monitoring.setVerified.mutate({ orgId: umkmOrg.id, verified: true });
    assert.ok((await kinds(umkm)).includes("org_verified"));
    const dir = await client("").directory.search.query({ verifiedOnly: true });
    assert.ok(dir.items.some((o) => o.id === umkmOrg.id));

    // Proposal Mitra -> UMKM menerima notifikasi; accept -> Mitra & Pemda diberi tahu.
    const mitra = await userWithCookie("x-mitra@koneksa.test", "mitra");
    await mitra.organization.upsertProfile.mutate({
      name: "Ritel Integrasi",
      category: "Lainnya",
      city: "Kota Bandung",
      description: "Jaringan ritel untuk pengujian integrasi lintas role.",
      partnerKind: "ritel",
      supportTypes: ["reseller"],
    });
    await mitra.organization.setPublished.mutate({ published: true });
    const proposal = await mitra.proposal.send.mutate({
      receiverOrgId: umkmOrg.id,
      type: "reseller",
      title: "Reseller batik di 10 toko",
      message: "Kami ingin menjual batik Anda di 10 toko ritel kami di Bandung.",
    });
    assert.ok((await kinds(umkm)).includes("proposal_received"));
    const { partnershipId } = await umkm.proposal.respond.mutate({
      id: proposal.id,
      decision: "accepted",
    });
    const pid = partnershipId!;
    assert.ok((await kinds(mitra)).includes("proposal_accepted"));
    assert.ok((await kinds(pemda)).includes("partnership_created"));

    await mitra.partnership.proposeAgreement.mutate({
      partnershipId: pid,
      summary: "Reseller batik di 10 toko.",
      scope: "Kota Bandung, konsinyasi.",
      targets: "200 lembar/bulan",
      startDate: "2026-12-01",
      endDate: "2027-05-31",
    });
    assert.ok((await kinds(umkm)).includes("agreement_proposed"));
    await umkm.partnership.approveAgreement.mutate({ id: pid, version: 1 });
    assert.ok((await kinds(mitra)).includes("partnership_started"));
    assert.ok((await kinds(pemda)).includes("partnership_started"));

    // Pemda tetap tidak bisa mengubah kemitraan, tetapi bisa mengirim pengingat.
    await assert.rejects(
      () =>
        pemda.partnership.addProgress.mutate({
          partnershipId: pid,
          title: "Coba",
          note: "Pemda mencoba menulis progres",
          progressPct: 10,
        }),
      isCode("FORBIDDEN")
    );
    const beforeRemind = await pemda.partnership.get.query({ id: pid });
    await pemda.monitoring.remind.mutate({
      partnershipId: pid,
      message: "Mohon catat progres penjualan bulan ini.",
    });
    await assert.rejects(
      () => pemda.monitoring.remind.mutate({ partnershipId: pid, message: "Pengingat kedua." }),
      isCode("TOO_MANY_REQUESTS")
    );
    assert.ok((await kinds(umkm)).includes("pemda_reminder"));
    assert.ok((await kinds(mitra)).includes("pemda_reminder"));
    const afterRemind = await pemda.partnership.get.query({ id: pid });
    assert.equal(afterRemind.status, "ongoing");
    assert.equal(afterRemind.lastActivityAt.getTime(), beforeRemind.lastActivityAt.getTime());
    assert.ok(afterRemind.timeline.some((e) => e.action === "pemda.remind"));

    // Detail pelaku usaha di monitoring memuat kemitraan & hitungan proposal (tanpa isi).
    const acc = await pemda.monitoring.account.query({ userId: umkmUserId });
    assert.equal(acc.stage, "verified");
    assert.equal(acc.partnerships.length, 1);
    assert.ok(acc.proposals.some((p) => p.direction === "received" && p.status === "accepted"));

    // Notifikasi milik sendiri bisa ditandai dibaca.
    assert.ok((await umkm.notification.unreadCount.query()) > 0);
    await umkm.notification.markRead.mutate({});
    assert.equal(await umkm.notification.unreadCount.query(), 0);

    // Hanya Admin yang dapat menonaktifkan akun; sesi akun itu langsung dicabut.
    await assert.rejects(
      () => pemda.monitoring.setAccountStatus.mutate({ userId: umkmUserId, status: "disabled" }),
      isCode("FORBIDDEN")
    );
    await admin.monitoring.setAccountStatus.mutate({ userId: umkmUserId, status: "disabled" });
    await assert.rejects(() => umkm.auth.me.query(), isCode("UNAUTHORIZED"));
    const hidden = await client("").directory.search.query({ verifiedOnly: true });
    assert.equal(
      hidden.items.some((o) => o.id === umkmOrg.id),
      false
    );
  });

  it("membersihkan gambar unggahan lama yang tidak dipakai, bukan yang dipakai atau baru", async () => {
    const umkm = await userWithCookie("gambar@koneksa.test", "umkm");
    const db = app.get(DbService).db;
    const upload = async (size: number) =>
      (await umkm.media.upload.mutate({ data: png(size, size).toString("base64") })).url;
    const status = async (url: string) => (await fetch(`${baseUrl}${url}`)).status;
    const saveLogo = (logoUrl: string) =>
      umkm.organization.upsertProfile.mutate({
        name: "Uji Gambar",
        category: "Kuliner",
        city: "Bandung",
        description: "Profil untuk menguji pembersihan gambar.",
        logoUrl,
      });

    const oldLogo = await upload(32);
    const photo = await upload(33);
    const newLogo = await upload(34);
    await saveLogo(oldLogo);
    await umkm.product.create.mutate({
      name: "Produk Foto",
      priceIdr: 1000,
      unit: "pcs",
      imageUrl: photo,
    });
    await db.update(mediaFiles).set({ createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000) });
    const draft = await upload(35);

    await saveLogo(newLogo);
    assert.equal(await status(oldLogo), 404);
    assert.equal(await status(photo), 200);
    assert.equal(await status(newLogo), 200);
    assert.equal(await status(draft), 200);
  });
});
