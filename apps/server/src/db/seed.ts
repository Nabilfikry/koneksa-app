/**
 * Data contoh untuk demo KONEKSA Core. Jalankan: `bun run db:seed` (apps/server).
 * Hanya mengisi jika tabel users masih kosong; tidak pernah menghapus data.
 * Akun demo dan password-nya tercatat di apps/server/README.md.
 */
import { hashPassword } from "better-auth/crypto";
import { count } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { loadEnv } from "../config/env.js";
import type { CollabType, PartnershipStatus } from "../shared/domain.js";
import * as s from "./schema/index.js";

const DEMO_PASSWORD = "Koneksa123!";
const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.now();
const daysAgo = (d: number) => new Date(NOW - d * DAY);
const isoDate = (d: Date) => d.toISOString().slice(0, 10);

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

type OrgSeed = {
  email: string;
  person: string;
  type: "umkm" | "mitra";
  name: string;
  category: string;
  city: string;
  description: string;
  partnerKind?: "distributor" | "ritel" | "investor" | "penyedia_layanan";
  supportTypes?: CollabType[];
  supportOffered?: string;
  productionCapacity?: string;
  foundedYear?: number;
  status?: "draft" | "published";
  verified?: boolean;
  phone?: string;
  products?: { name: string; price: number; unit: string; description: string }[];
  needs?: { type: CollabType; title: string; description: string; status?: "open" | "closed" }[];
};

const UMKM: OrgSeed[] = [
  {
    email: "umkm@koneksa.id",
    person: "Sari Wulandari",
    type: "umkm",
    name: "Keripik Tempe Bu Sari",
    category: "Kuliner",
    city: "Kota Bandung",
    description:
      "Keripik tempe tipis dan renyah dari kedelai lokal, digoreng dengan minyak baru setiap hari. Berdiri sejak 2016 di Cibiru dengan 6 karyawan.",
    productionCapacity: "1.200 bungkus / minggu",
    foundedYear: 2016,
    verified: true,
    phone: "0812-2000-1111",
    products: [
      {
        name: "Keripik Tempe Original 200 g",
        price: 18000,
        unit: "bungkus",
        description: "Gurih bawang putih, tanpa MSG.",
      },
      {
        name: "Keripik Tempe Pedas Daun Jeruk 200 g",
        price: 20000,
        unit: "bungkus",
        description: "Cabai rawit dan daun jeruk purut.",
      },
      {
        name: "Paket Oleh-oleh 5 Rasa",
        price: 85000,
        unit: "kotak",
        description: "Lima varian dalam kotak kraft siap hadiah.",
      },
    ],
    needs: [
      {
        type: "distribusi",
        title: "Distributor ke minimarket Jabodetabek",
        description:
          "Mencari mitra distribusi untuk 50–100 gerai minimarket. Kapasitas siap 1.200 bungkus per minggu.",
      },
      {
        type: "private_label",
        title: "Kemasan dan desain merek baru",
        description: "Butuh pendampingan desain kemasan standing pouch dengan label gizi.",
      },
    ],
  },
  {
    email: "batik.cahaya@koneksa.id",
    person: "Dewi Lestari",
    type: "umkm",
    name: "Batik Cahaya Cimahi",
    category: "Fesyen",
    city: "Kota Cimahi",
    description:
      "Batik tulis dan cap motif khas Cimahi dengan pewarna alam. Melayani seragam instansi dan butik.",
    productionCapacity: "300 lembar kain / bulan",
    foundedYear: 2012,
    verified: true,
    products: [
      {
        name: "Kain Batik Tulis Motif Leuit",
        price: 450000,
        unit: "lembar",
        description: "Katun primisima 2 x 1,15 m.",
      },
      {
        name: "Kemeja Batik Cap Pria",
        price: 225000,
        unit: "pcs",
        description: "Ukuran S–XXL, lengan pendek.",
      },
    ],
    needs: [
      {
        type: "reseller",
        title: "Reseller butik di Jakarta & Surabaya",
        description: "Sistem konsinyasi atau beli putus untuk butik.",
      },
    ],
  },
  {
    email: "kopi.puntang@koneksa.id",
    person: "Asep Gunawan",
    type: "umkm",
    name: "Kopi Puntang Lestari",
    category: "Pertanian",
    city: "Kabupaten Bandung",
    description:
      "Kelompok tani kopi arabika Gunung Puntang, proses natural dan honey. Roasting dilakukan sendiri.",
    productionCapacity: "2 ton green bean / musim",
    foundedYear: 2018,
    products: [
      {
        name: "Arabika Puntang Natural 250 g",
        price: 95000,
        unit: "pak",
        description: "Notes jeruk, gula aren, cokelat.",
      },
      {
        name: "Green Bean Grade 1",
        price: 160000,
        unit: "kg",
        description: "Untuk roaster dan kedai.",
      },
    ],
    needs: [
      {
        type: "pendanaan",
        title: "Modal mesin roasting 5 kg",
        description: "Kebutuhan dana Rp150 juta untuk mesin roasting dan gudang.",
      },
    ],
  },
  {
    email: "anyaman@koneksa.id",
    person: "Rina Marlina",
    type: "umkm",
    name: "Anyaman Bambu Rengganis",
    category: "Kriya",
    city: "Kota Tasikmalaya",
    description:
      "Kerajinan anyaman bambu untuk dekorasi rumah dan hotel, dikerjakan 20 perajin ibu rumah tangga.",
    productionCapacity: "800 unit / bulan",
    foundedYear: 2015,
    products: [
      {
        name: "Kap Lampu Bambu Bulat",
        price: 135000,
        unit: "pcs",
        description: "Diameter 40 cm, finishing natural.",
      },
      {
        name: "Keranjang Serbaguna Set 3",
        price: 175000,
        unit: "set",
        description: "Tiga ukuran, tutup rotan.",
      },
    ],
    needs: [
      {
        type: "reseller",
        title: "Ritel dekorasi rumah",
        description: "Mencari ritel atau marketplace kurasi untuk produk dekorasi.",
      },
    ],
  },
  {
    email: "sambal.ratih@koneksa.id",
    person: "Ratih Purnama",
    type: "umkm",
    name: "Sambal Nyonya Ratih",
    category: "Kuliner",
    city: "Kota Bandung",
    description:
      "Sambal botol tanpa pengawet buatan, sudah PIRT dan halal. Varian bawang, cumi, dan roa.",
    productionCapacity: "2.000 botol / bulan",
    foundedYear: 2019,
    verified: true,
    products: [
      { name: "Sambal Bawang 150 ml", price: 28000, unit: "botol", description: "Pedas sedang." },
      {
        name: "Sambal Cumi 150 ml",
        price: 38000,
        unit: "botol",
        description: "Cumi asin pilihan.",
      },
      { name: "Sambal Roa 150 ml", price: 42000, unit: "botol", description: "Ikan roa asap." },
    ],
    needs: [
      {
        type: "distribusi",
        title: "Masuk ke jaringan supermarket",
        description: "Siap memenuhi persyaratan listing dan barcode.",
      },
    ],
  },
  {
    email: "sabun.asri@koneksa.id",
    person: "Nur Aini",
    type: "umkm",
    name: "Sabun Herbal Asri",
    category: "Kecantikan",
    city: "Kota Bogor",
    description: "Sabun cold process dari minyak kelapa dan bahan herbal lokal, terdaftar BPOM.",
    productionCapacity: "3.000 batang / bulan",
    foundedYear: 2017,
    products: [
      {
        name: "Sabun Sereh Wangi 100 g",
        price: 25000,
        unit: "batang",
        description: "Untuk kulit normal.",
      },
      {
        name: "Sabun Kopi Scrub 100 g",
        price: 27000,
        unit: "batang",
        description: "Eksfoliasi lembut.",
      },
    ],
    needs: [
      {
        type: "pendampingan",
        title: "Pendampingan ekspor",
        description: "Butuh mentor untuk sertifikasi dan ekspor ke Malaysia.",
        status: "closed",
      },
    ],
  },
  {
    email: "rajut.dago@koneksa.id",
    person: "Fitri Handayani",
    type: "umkm",
    name: "Rajut Kreasi Dago",
    category: "Fesyen",
    city: "Kota Bandung",
    description:
      "Tas dan aksesori rajut tangan dengan benang katun. Menerima pesanan custom korporat.",
    productionCapacity: "400 pcs / bulan",
    foundedYear: 2020,
    products: [
      {
        name: "Tas Rajut Tote",
        price: 185000,
        unit: "pcs",
        description: "Benang katun susu, tali kulit sintetis.",
      },
      { name: "Dompet Koin Rajut", price: 45000, unit: "pcs", description: "Aneka warna pastel." },
    ],
    needs: [
      {
        type: "distribusi",
        title: "Distribusi ke toko suvenir",
        description: "Fokus area wisata Bandung dan Bali.",
      },
    ],
  },
  {
    email: "madu.ciwidey@koneksa.id",
    person: "Hendra Saputra",
    type: "umkm",
    name: "Madu Hutan Ciwidey",
    category: "Pertanian",
    city: "Kabupaten Bandung",
    description:
      "Madu hutan dan madu klanceng dari peternak lebah Ciwidey. Hasil uji lab kadar air tersedia.",
    productionCapacity: "500 botol / bulan",
    foundedYear: 2014,
    products: [
      {
        name: "Madu Hutan 500 g",
        price: 120000,
        unit: "botol",
        description: "Kadar air di bawah 22%.",
      },
      {
        name: "Madu Klanceng 250 g",
        price: 150000,
        unit: "botol",
        description: "Rasa asam segar.",
      },
    ],
    needs: [
      {
        type: "reseller",
        title: "Reseller toko oleh-oleh",
        description: "Diskon reseller 20% untuk toko oleh-oleh.",
      },
    ],
  },
  {
    email: "dodol.garut@koneksa.id",
    person: "Iwan Kurnia",
    type: "umkm",
    name: "Dodol Garut Wangi",
    category: "Kuliner",
    city: "Kabupaten Garut",
    description: "Profil masih disusun oleh pemilik usaha.",
    status: "draft",
  },
];

const MITRA: OrgSeed[] = [
  {
    email: "mitra@koneksa.id",
    person: "Bambang Hartono",
    type: "mitra",
    name: "PT Distribusi Nusantara Jaya",
    category: "Lainnya",
    city: "Kota Bandung",
    partnerKind: "distributor",
    supportTypes: ["distribusi", "reseller"],
    description:
      "Distributor FMCG dengan jaringan 1.400 gerai minimarket dan toko modern di Jawa Barat dan Jabodetabek.",
    supportOffered: "Distribusi ke minimarket, gudang transit, pengurusan listing dan barcode.",
  },
  {
    email: "priangan@koneksa.id",
    person: "Lina Kusuma",
    type: "mitra",
    name: "Toko Oleh-Oleh Priangan",
    category: "Lainnya",
    city: "Kota Bandung",
    partnerKind: "ritel",
    supportTypes: ["reseller"],
    description: "Jaringan 12 toko oleh-oleh di Bandung Raya dan rest area tol Cipularang.",
    supportOffered: "Rak display, konsinyasi 30 hari, promosi musim liburan.",
  },
  {
    email: "modaltumbuh@koneksa.id",
    person: "Arief Rahman",
    type: "mitra",
    name: "Modal Tumbuh Ventura",
    category: "Lainnya",
    city: "DKI Jakarta",
    partnerKind: "investor",
    supportTypes: ["pendanaan", "pendampingan"],
    description:
      "Pembiayaan modal kerja dan alat produksi untuk UMKM agrikultur dan pangan olahan.",
    supportOffered: "Pembiayaan Rp50–500 juta dengan skema bagi hasil serta pendampingan keuangan.",
  },
  {
    email: "kemaskreatif@koneksa.id",
    person: "Yusuf Pratama",
    type: "mitra",
    name: "Kemas Kreatif Studio",
    category: "Jasa",
    city: "Kota Bandung",
    partnerKind: "penyedia_layanan",
    supportTypes: ["private_label", "pendampingan"],
    description: "Studio desain kemasan dan branding untuk produk pangan dan kecantikan.",
    supportOffered: "Desain kemasan, foto produk, cetak kemasan minimum 500 pcs.",
  },
];

type Db = ReturnType<typeof drizzle<typeof s>>;

export async function seed(db: Db) {
  const hash = await hashPassword(DEMO_PASSWORD);

  async function createUser(
    email: string,
    name: string,
    role: "umkm" | "mitra" | "pemda" | "admin"
  ) {
    const id = crypto.randomUUID();
    await db
      .insert(s.users)
      .values({ id, email, name, role, emailVerified: true, createdAt: daysAgo(90) });
    await db.insert(s.accounts).values({
      id: crypto.randomUUID(),
      accountId: id,
      providerId: "credential",
      userId: id,
      password: hash,
    });
    return id;
  }

  type Ref = { id: string; userId: string; role: "umkm" | "mitra"; needIds: string[] };
  const orgs: Record<string, Ref> = {};

  for (const o of [...UMKM, ...MITRA]) {
    const userId = await createUser(o.email, o.person, o.type);
    const [org] = await db
      .insert(s.organizations)
      .values({
        ownerUserId: userId,
        type: o.type,
        name: o.name,
        slug: slugify(o.name),
        category: o.category,
        city: o.city,
        description: o.description,
        partnerKind: o.partnerKind ?? null,
        supportTypes: o.supportTypes ?? [],
        supportOffered: o.supportOffered ?? null,
        productionCapacity: o.productionCapacity ?? null,
        foundedYear: o.foundedYear ?? null,
        contactPhone: o.phone ?? null,
        status: o.status ?? "published",
        verifiedAt: o.verified ? daysAgo(30) : null,
        createdAt: daysAgo(80),
      })
      .returning({ id: s.organizations.id });
    for (const p of o.products ?? []) {
      await db.insert(s.products).values({
        orgId: org!.id,
        name: p.name,
        priceIdr: p.price,
        unit: p.unit,
        description: p.description,
      });
    }
    const needIds: string[] = [];
    for (const n of o.needs ?? []) {
      const [row] = await db
        .insert(s.businessNeeds)
        .values({
          orgId: org!.id,
          type: n.type,
          title: n.title,
          description: n.description,
          status: n.status ?? "open",
        })
        .returning({ id: s.businessNeeds.id });
      needIds.push(row!.id);
    }
    orgs[o.email] = { id: org!.id, userId, role: o.type, needIds };
  }

  await createUser("pemda@koneksa.id", "Dinas Koperasi dan UMKM Kota Bandung", "pemda");
  await createUser("admin@koneksa.id", "Admin KONEKSA", "admin");

  const O = (email: string) => orgs[email]!;
  const isUmkm = (email: string) => UMKM.some((u) => u.email === email);

  async function audit(
    actor: Ref,
    module: string,
    action: string,
    entity: string,
    entityId: string,
    at: Date,
    meta: Record<string, unknown> = {}
  ) {
    await db.insert(s.auditLogs).values({
      actorId: actor.userId,
      actorRole: actor.role,
      actorOrgId: actor.id,
      module,
      action,
      entity,
      entityId,
      meta,
      createdAt: at,
    });
  }

  type P = {
    from: string;
    to: string;
    type: CollabType;
    title: string;
    message: string;
    needIdx?: number;
    status: "pending" | "accepted" | "rejected" | "withdrawn";
    sentDaysAgo: number;
    respondedDaysAgo?: number;
    note?: string;
  };

  async function proposal(p: P) {
    const sender = O(p.from);
    const receiver = O(p.to);
    const umkm = isUmkm(p.from) ? sender : receiver;
    const needId = p.needIdx !== undefined ? umkm.needIds[p.needIdx]! : null;
    const responder = p.status === "withdrawn" ? sender : receiver;
    const [row] = await db
      .insert(s.proposals)
      .values({
        senderOrgId: sender.id,
        receiverOrgId: receiver.id,
        senderUserId: sender.userId,
        needId,
        type: p.type,
        title: p.title,
        message: p.message,
        status: p.status,
        responseNote: p.note ?? null,
        respondedBy: p.respondedDaysAgo !== undefined ? responder.userId : null,
        respondedAt: p.respondedDaysAgo !== undefined ? daysAgo(p.respondedDaysAgo) : null,
        createdAt: daysAgo(p.sentDaysAgo),
      })
      .returning({ id: s.proposals.id });
    await audit(sender, "proposal", "proposal.send", "proposal", row!.id, daysAgo(p.sentDaysAgo));
    if (p.respondedDaysAgo !== undefined) {
      const action =
        p.status === "accepted"
          ? "proposal.accept"
          : p.status === "rejected"
            ? "proposal.reject"
            : "proposal.withdraw";
      await audit(responder, "proposal", action, "proposal", row!.id, daysAgo(p.respondedDaysAgo));
    }
    return { id: row!.id, receiver };
  }

  type Side = "umkm" | "mitra";
  type K = {
    proposal: Awaited<ReturnType<typeof proposal>>;
    umkm: string;
    mitra: string;
    type: CollabType;
    title: string;
    status: PartnershipStatus;
    createdDaysAgo: number;
    lastActivityDaysAgo: number;
    versions?: {
      by: Side;
      daysAgo: number;
      summary: string;
      scope: string;
      targets: string;
      months: number;
      approvedBy: Side[];
    }[];
    startedDaysAgo?: number;
    progress?: { by: Side; daysAgo: number; pct: number; title: string; note: string }[];
    completion?: {
      by: Side;
      daysAgo: number;
      summary: string;
      realization: string;
      value: number;
      approvedDaysAgo?: number;
    };
  };

  async function partnership(k: K) {
    const umkm = O(k.umkm);
    const mitra = O(k.mitra);
    const side = (x: Side) => (x === "umkm" ? umkm : mitra);
    const [row] = await db
      .insert(s.partnerships)
      .values({
        proposalId: k.proposal.id,
        umkmOrgId: umkm.id,
        mitraOrgId: mitra.id,
        type: k.type,
        title: k.title,
        status: k.status,
        currentVersion: k.versions?.length ?? 0,
        completionRound: k.completion ? 1 : 0,
        completionRequestedBy:
          k.completion && k.status === "completion_requested"
            ? side(k.completion.by).id
            : k.completion
              ? side(k.completion.by).id
              : null,
        lastActivityAt: daysAgo(k.lastActivityDaysAgo),
        startedAt: k.startedDaysAgo !== undefined ? daysAgo(k.startedDaysAgo) : null,
        completedAt:
          k.completion?.approvedDaysAgo !== undefined
            ? daysAgo(k.completion.approvedDaysAgo)
            : null,
        createdAt: daysAgo(k.createdDaysAgo),
      })
      .returning({ id: s.partnerships.id });
    const id = row!.id;
    await audit(
      k.proposal.receiver,
      "partnership",
      "partnership.create",
      "partnership",
      id,
      daysAgo(k.createdDaysAgo),
      { status: "drafting" }
    );

    for (const [i, v] of (k.versions ?? []).entries()) {
      const at = daysAgo(v.daysAgo);
      const start = new Date(at.getTime() + 7 * DAY);
      const end = new Date(start.getTime() + v.months * 30 * DAY);
      await db.insert(s.agreementVersions).values({
        partnershipId: id,
        version: i + 1,
        summary: v.summary,
        scope: v.scope,
        targets: v.targets,
        startDate: isoDate(start),
        endDate: isoDate(end),
        createdByOrgId: side(v.by).id,
        createdBy: side(v.by).userId,
        createdAt: at,
      });
      await audit(side(v.by), "partnership", "agreement.propose", "partnership", id, at, {
        version: i + 1,
      });
      for (const [j, who] of v.approvedBy.entries()) {
        const ap = new Date(at.getTime() + j * 3600 * 1000 + (who === v.by ? 0 : DAY));
        await db.insert(s.approvals).values({
          partnershipId: id,
          subject: "agreement",
          version: i + 1,
          orgId: side(who).id,
          userId: side(who).userId,
          createdAt: ap,
        });
        if (who !== v.by)
          await audit(side(who), "partnership", "agreement.approve", "partnership", id, ap, {
            version: i + 1,
          });
      }
    }
    if (k.startedDaysAgo !== undefined) {
      await audit(
        umkm,
        "partnership",
        "partnership.start",
        "partnership",
        id,
        daysAgo(k.startedDaysAgo),
        { from: "awaiting_approval", to: "ongoing" }
      );
    }
    for (const p of k.progress ?? []) {
      await db.insert(s.progressUpdates).values({
        partnershipId: id,
        orgId: side(p.by).id,
        authorId: side(p.by).userId,
        title: p.title,
        note: p.note,
        progressPct: p.pct,
        createdAt: daysAgo(p.daysAgo),
      });
      await audit(
        side(p.by),
        "partnership",
        "progress.add",
        "partnership",
        id,
        daysAgo(p.daysAgo),
        { progressPct: p.pct }
      );
    }
    if (k.completion) {
      const c = k.completion;
      await db.insert(s.partnershipResults).values({
        partnershipId: id,
        summary: c.summary,
        realization: c.realization,
        declaredValueIdr: c.value,
        createdBy: side(c.by).userId,
        createdAt: daysAgo(c.daysAgo),
      });
      await db.insert(s.approvals).values({
        partnershipId: id,
        subject: "completion",
        version: 1,
        orgId: side(c.by).id,
        userId: side(c.by).userId,
        createdAt: daysAgo(c.daysAgo),
      });
      await audit(
        side(c.by),
        "partnership",
        "completion.request",
        "partnership",
        id,
        daysAgo(c.daysAgo),
        { to: "completion_requested" }
      );
      if (c.approvedDaysAgo !== undefined) {
        const other = c.by === "umkm" ? mitra : umkm;
        await db.insert(s.approvals).values({
          partnershipId: id,
          subject: "completion",
          version: 1,
          orgId: other.id,
          userId: other.userId,
          createdAt: daysAgo(c.approvedDaysAgo),
        });
        await audit(
          other,
          "partnership",
          "completion.approve",
          "partnership",
          id,
          daysAgo(c.approvedDaysAgo),
          { to: "completed" }
        );
      }
    }
  }

  // 1. Mitra demo -> UMKM demo: distribusi, berjalan.
  const p1 = await proposal({
    from: "mitra@koneksa.id",
    to: "umkm@koneksa.id",
    type: "distribusi",
    needIdx: 0,
    status: "accepted",
    title: "Distribusi keripik tempe ke 60 minimarket",
    sentDaysAgo: 40,
    respondedDaysAgo: 38,
    message:
      "Kami tertarik mendistribusikan keripik tempe Ibu ke 60 gerai minimarket mitra kami di Bekasi dan Depok. Skema beli putus dengan pembayaran 30 hari.",
  });
  await partnership({
    proposal: p1,
    umkm: "umkm@koneksa.id",
    mitra: "mitra@koneksa.id",
    type: "distribusi",
    status: "ongoing",
    title: "Distribusi keripik tempe ke 60 minimarket",
    createdDaysAgo: 38,
    lastActivityDaysAgo: 3,
    startedDaysAgo: 33,
    versions: [
      {
        by: "mitra",
        daysAgo: 36,
        months: 6,
        approvedBy: ["mitra"],
        summary: "Distribusi ke 40 gerai dengan skema beli putus.",
        scope: "40 gerai di Kota Bekasi.",
        targets: "800 bungkus per minggu.",
      },
      {
        by: "umkm",
        daysAgo: 34,
        months: 6,
        approvedBy: ["umkm", "mitra"],
        summary:
          "Distribusi keripik tempe Bu Sari ke 60 gerai minimarket di Bekasi dan Depok dengan skema beli putus, tempo pembayaran 30 hari.",
        scope:
          "60 gerai minimarket di Kota Bekasi dan Kota Depok. UMKM mengirim ke gudang transit Cikarang setiap Senin.",
        targets: "1.000 bungkus per minggu; retur maksimal 3%; evaluasi pada bulan ketiga.",
      },
    ],
    progress: [
      {
        by: "umkm",
        daysAgo: 28,
        pct: 15,
        title: "Pengiriman perdana",
        note: "1.000 bungkus dikirim ke gudang Cikarang. Barcode sudah terdaftar.",
      },
      {
        by: "mitra",
        daysAgo: 20,
        pct: 35,
        title: "Produk tampil di 42 gerai",
        note: "Penjualan minggu pertama 610 bungkus.",
      },
      {
        by: "umkm",
        daysAgo: 10,
        pct: 50,
        title: "Kapasitas produksi naik",
        note: "Menambah 2 karyawan. Pengiriman keempat selesai.",
      },
      {
        by: "mitra",
        daysAgo: 3,
        pct: 60,
        title: "Seluruh 60 gerai aktif",
        note: "Retur bulan ini 1,8%.",
      },
    ],
  });

  // 2. Kemas Kreatif -> UMKM demo: menunggu persetujuan UMKM untuk versi 2.
  const p2 = await proposal({
    from: "kemaskreatif@koneksa.id",
    to: "umkm@koneksa.id",
    type: "private_label",
    needIdx: 1,
    status: "accepted",
    title: "Redesain kemasan standing pouch",
    sentDaysAgo: 12,
    respondedDaysAgo: 11,
    message:
      "Kami menawarkan paket redesain kemasan lengkap dengan label gizi dan cetak 2.000 pouch pertama.",
  });
  await partnership({
    proposal: p2,
    umkm: "umkm@koneksa.id",
    mitra: "kemaskreatif@koneksa.id",
    type: "private_label",
    status: "awaiting_approval",
    title: "Redesain kemasan standing pouch",
    createdDaysAgo: 11,
    lastActivityDaysAgo: 2,
    versions: [
      {
        by: "mitra",
        daysAgo: 9,
        months: 2,
        approvedBy: ["mitra"],
        summary: "Desain 3 varian kemasan dan cetak 1.500 pouch.",
        scope: "Desain dan cetak.",
        targets: "Selesai dalam 6 minggu.",
      },
      {
        by: "mitra",
        daysAgo: 2,
        months: 2,
        approvedBy: ["mitra"],
        summary:
          "Desain 5 varian kemasan standing pouch, label gizi, dan cetak 2.000 pouch pertama dengan biaya cetak dibagi 50:50.",
        scope: "Riset visual, 2 kali revisi desain, pengurusan label gizi, cetak 2.000 pouch.",
        targets: "Desain final minggu ke-3; pouch terkirim minggu ke-6.",
      },
    ],
  });

  // 3. Proposal keluar UMKM demo, menunggu jawaban Mitra.
  await proposal({
    from: "umkm@koneksa.id",
    to: "priangan@koneksa.id",
    type: "reseller",
    status: "pending",
    title: "Titip jual paket oleh-oleh di 12 toko",
    sentDaysAgo: 2,
    message:
      "Kami ingin menitipkan Paket Oleh-oleh 5 Rasa di toko Priangan dengan margin 25% untuk toko.",
  });

  // 4. Modal Tumbuh -> Kopi Puntang: menunggu persetujuan UMKM.
  const p4 = await proposal({
    from: "modaltumbuh@koneksa.id",
    to: "kopi.puntang@koneksa.id",
    type: "pendanaan",
    needIdx: 0,
    status: "accepted",
    title: "Pembiayaan mesin roasting 5 kg",
    sentDaysAgo: 18,
    respondedDaysAgo: 16,
    message:
      "Kami dapat membiayai mesin roasting dengan skema bagi hasil 24 bulan. Platform hanya mencatat kesepakatan; dana disalurkan di luar KONEKSA.",
  });
  await partnership({
    proposal: p4,
    umkm: "kopi.puntang@koneksa.id",
    mitra: "modaltumbuh@koneksa.id",
    type: "pendanaan",
    status: "awaiting_approval",
    title: "Pembiayaan mesin roasting 5 kg",
    createdDaysAgo: 16,
    lastActivityDaysAgo: 6,
    versions: [
      {
        by: "mitra",
        daysAgo: 6,
        months: 24,
        approvedBy: ["mitra"],
        summary: "Pembiayaan Rp150 juta untuk mesin roasting 5 kg dan renovasi gudang.",
        scope: "Pengadaan mesin, instalasi, pelatihan operator.",
        targets: "Kapasitas roasting 400 kg per bulan dalam 6 bulan.",
      },
    ],
  });

  // 5. Distribusi Nusantara -> Batik Cahaya: berjalan tetapi macet (> 14 hari tanpa aktivitas).
  const p5 = await proposal({
    from: "mitra@koneksa.id",
    to: "batik.cahaya@koneksa.id",
    type: "distribusi",
    status: "accepted",
    title: "Distribusi kemeja batik ke ritel modern",
    sentDaysAgo: 60,
    respondedDaysAgo: 58,
    message: "Kami ingin memasukkan kemeja batik cap ke 15 department store mitra kami.",
  });
  await partnership({
    proposal: p5,
    umkm: "batik.cahaya@koneksa.id",
    mitra: "mitra@koneksa.id",
    type: "distribusi",
    status: "ongoing",
    title: "Distribusi kemeja batik ke ritel modern",
    createdDaysAgo: 58,
    lastActivityDaysAgo: 22,
    startedDaysAgo: 53,
    versions: [
      {
        by: "mitra",
        daysAgo: 55,
        months: 6,
        approvedBy: ["mitra", "umkm"],
        summary: "Distribusi kemeja batik cap ke 15 department store.",
        scope: "Bandung, Jakarta, dan Bekasi.",
        targets: "300 kemeja per bulan.",
      },
    ],
    progress: [
      {
        by: "umkm",
        daysAgo: 22,
        pct: 20,
        title: "Pengiriman pertama",
        note: "200 kemeja dikirim. Menunggu jadwal display.",
      },
    ],
  });

  // 6. Kemas Kreatif -> Sabun Asri: selesai dengan hasil.
  const p6 = await proposal({
    from: "kemaskreatif@koneksa.id",
    to: "sabun.asri@koneksa.id",
    type: "pendampingan",
    needIdx: 0,
    status: "accepted",
    title: "Pendampingan kemasan ekspor",
    sentDaysAgo: 85,
    respondedDaysAgo: 83,
    message: "Kami bantu kemasan dan label berbahasa Inggris-Melayu untuk ekspor.",
  });
  await partnership({
    proposal: p6,
    umkm: "sabun.asri@koneksa.id",
    mitra: "kemaskreatif@koneksa.id",
    type: "pendampingan",
    status: "completed",
    title: "Pendampingan kemasan ekspor",
    createdDaysAgo: 83,
    lastActivityDaysAgo: 8,
    startedDaysAgo: 78,
    versions: [
      {
        by: "mitra",
        daysAgo: 80,
        months: 2,
        approvedBy: ["mitra", "umkm"],
        summary: "Desain kemasan dan label ekspor untuk 2 varian sabun.",
        scope: "Desain, label, cetak 3.000 kotak.",
        targets: "Sampel siap dikirim ke Malaysia.",
      },
    ],
    progress: [
      {
        by: "mitra",
        daysAgo: 60,
        pct: 40,
        title: "Desain final",
        note: "Desain final disetujui kedua pihak.",
      },
      {
        by: "umkm",
        daysAgo: 30,
        pct: 80,
        title: "Cetak dan kirim sampel",
        note: "3.000 kotak tercetak, sampel dikirim ke buyer Johor.",
      },
    ],
    completion: {
      by: "umkm",
      daysAgo: 12,
      summary: "Kemasan ekspor selesai dan diterima buyer.",
      realization: "Pesanan pertama 2.400 batang ke Johor Bahru.",
      value: 64_800_000,
      approvedDaysAgo: 8,
    },
  });

  // 7. Priangan -> Madu Ciwidey: Mitra meminta konfirmasi selesai.
  const p7 = await proposal({
    from: "priangan@koneksa.id",
    to: "madu.ciwidey@koneksa.id",
    type: "reseller",
    needIdx: 0,
    status: "accepted",
    title: "Reseller madu di toko Priangan",
    sentDaysAgo: 70,
    respondedDaysAgo: 69,
    message: "Kami ingin menjual madu hutan di 12 toko dengan diskon reseller 20%.",
  });
  await partnership({
    proposal: p7,
    umkm: "madu.ciwidey@koneksa.id",
    mitra: "priangan@koneksa.id",
    type: "reseller",
    status: "completion_requested",
    title: "Reseller madu di toko Priangan",
    createdDaysAgo: 69,
    lastActivityDaysAgo: 4,
    startedDaysAgo: 65,
    versions: [
      {
        by: "mitra",
        daysAgo: 67,
        months: 2,
        approvedBy: ["mitra", "umkm"],
        summary: "Reseller madu hutan dan klanceng di 12 toko.",
        scope: "12 toko Priangan.",
        targets: "600 botol dalam 2 bulan.",
      },
    ],
    progress: [
      {
        by: "mitra",
        daysAgo: 30,
        pct: 70,
        title: "Penjualan bulan pertama",
        note: "Terjual 430 botol.",
      },
      {
        by: "umkm",
        daysAgo: 10,
        pct: 95,
        title: "Pasokan terakhir",
        note: "Pasokan terakhir sudah dikirim.",
      },
    ],
    completion: {
      by: "mitra",
      daysAgo: 4,
      summary: "Target reseller tercapai.",
      realization: "Terjual 640 botol di 12 toko.",
      value: 76_800_000,
    },
  });

  // 8. Distribusi Nusantara -> Rajut Dago: diterima, kesepakatan belum disusun.
  const p8 = await proposal({
    from: "mitra@koneksa.id",
    to: "rajut.dago@koneksa.id",
    type: "distribusi",
    needIdx: 0,
    status: "accepted",
    title: "Distribusi tas rajut ke toko suvenir bandara",
    sentDaysAgo: 5,
    respondedDaysAgo: 4,
    message: "Kami punya akses ke 8 toko suvenir di bandara Kertajati dan Soekarno-Hatta.",
  });
  await partnership({
    proposal: p8,
    umkm: "rajut.dago@koneksa.id",
    mitra: "mitra@koneksa.id",
    type: "distribusi",
    status: "drafting",
    title: "Distribusi tas rajut ke toko suvenir bandara",
    createdDaysAgo: 4,
    lastActivityDaysAgo: 4,
  });

  // 9. Proposal yang tidak berlanjut + proposal masuk untuk akun demo Mitra.
  await proposal({
    from: "anyaman@koneksa.id",
    to: "priangan@koneksa.id",
    type: "reseller",
    needIdx: 0,
    status: "rejected",
    note: "Kategori dekorasi belum masuk rencana toko tahun ini.",
    title: "Display kap lampu bambu",
    sentDaysAgo: 25,
    respondedDaysAgo: 22,
    message: "Kami menawarkan kap lampu dan keranjang bambu untuk display toko Anda.",
  });
  await proposal({
    from: "sambal.ratih@koneksa.id",
    to: "mitra@koneksa.id",
    type: "distribusi",
    needIdx: 0,
    status: "withdrawn",
    title: "Distribusi sambal botol",
    sentDaysAgo: 30,
    respondedDaysAgo: 27,
    message: "Kami ingin masuk ke jaringan minimarket Bapak/Ibu.",
  });
  await proposal({
    from: "sambal.ratih@koneksa.id",
    to: "mitra@koneksa.id",
    type: "distribusi",
    status: "pending",
    title: "Distribusi sambal botol ke supermarket",
    sentDaysAgo: 1,
    message:
      "Setelah melengkapi barcode dan uji lab, kami ingin mengajukan kembali distribusi 3 varian sambal ke jaringan supermarket.",
  });
  await proposal({
    from: "priangan@koneksa.id",
    to: "anyaman@koneksa.id",
    type: "reseller",
    needIdx: 0,
    status: "pending",
    title: "Uji coba keranjang bambu di 3 toko",
    sentDaysAgo: 3,
    message: "Kami ingin uji coba selama 3 bulan untuk keranjang serbaguna.",
  });
}

export async function runSeed() {
  const env = loadEnv();
  const client = postgres(env.DATABASE_URL, { max: 1 });
  const db = drizzle(client, { schema: s });
  try {
    const [row] = await db.select({ n: count() }).from(s.users);
    if (Number(row?.n ?? 0) > 0) {
      console.log(
        "[seed] Tabel users tidak kosong; seed dilewati agar data yang ada tidak tertimpa."
      );
      return;
    }
    await db.transaction(async (tx) => seed(tx as unknown as Db));
    console.log("[seed] Data demo KONEKSA berhasil dibuat. Lihat README untuk akun demo.");
  } finally {
    await client.end();
  }
}
