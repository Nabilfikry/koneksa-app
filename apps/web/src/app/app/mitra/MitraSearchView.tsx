"use client";

import { useDeferredValue, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Building2, MapPin, Search, Send } from "lucide-react";
import { EmptyState } from "@/components/koneksa/EmptyState";
import { OrgAvatar } from "@/components/koneksa/OrgAvatar";
import { PageHeader } from "@/components/koneksa/PageHeader";
import { SendProposalDialog } from "@/components/koneksa/SendProposalDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  COLLAB_TYPES,
  COLLAB_TYPE_LABEL,
  PARTNER_KINDS,
  PARTNER_KIND_LABEL,
  type CollabType,
  type PartnerKind,
} from "@/lib/domain";
import { useMyOrg } from "@/lib/me";
import { useTRPC } from "@/lib/trpc/client";
import { useHydratedQuery } from "@/lib/hydration";

/** UMKM mencari Mitra berdasarkan jenis dukungan, lalu mengirim proposal (FR-12.1, FR-16.2). */
export function MitraSearchView() {
  const published = useMyOrg().status === "published";
  const trpc = useTRPC();
  const [q, setQ] = useState("");
  const [supportType, setSupportType] = useState<CollabType | "">("");
  const [partnerKind, setPartnerKind] = useState<PartnerKind | "">("");
  const dq = useDeferredValue(q.trim());
  const list = useHydratedQuery(
    trpc.directory.mitra.queryOptions({
      q: dq || undefined,
      supportType: supportType || undefined,
      partnerKind: partnerKind || undefined,
    })
  );
  const needs = useHydratedQuery(trpc.need.list.queryOptions());
  const openNeeds = (needs.data ?? []).filter((n) => n.status === "open");

  return (
    <>
      <PageHeader
        title="Cari Mitra Industri"
        description="Distributor, ritel, investor, dan penyedia layanan yang sudah mempublikasikan profilnya."
        crumbs={[{ label: "Dashboard", href: "/app" }, { label: "Cari Mitra" }]}
      />
      {!published ? (
        <div className="mb-5 flex flex-col gap-3 rounded-xl bg-lightwarning p-4 text-sm sm:flex-row sm:items-center">
          <p className="flex-1 text-ink">
            Publikasikan profil usaha Anda terlebih dahulu agar dapat mengirim proposal.
          </p>
          <Button size="sm" variant="outline" asChild>
            <Link href="/app/profil">Ke profil usaha</Link>
          </Button>
        </div>
      ) : null}
      <div className="mb-6 grid gap-3 rounded-xl bg-card p-4 shadow-card md:grid-cols-[2fr_1fr_1fr] dark:border dark:border-hairline">
        <div className="relative">
          <label htmlFor="m-q" className="sr-only">
            Cari nama Mitra
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <Input
            id="m-q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama Mitra…"
            className="pl-10"
          />
        </div>
        <Select
          aria-label="Jenis dukungan"
          value={supportType}
          onValueChange={(v) => setSupportType(v as CollabType | "")}
          options={[
            { value: "", label: "Semua dukungan" },
            ...COLLAB_TYPES.map((t) => ({ value: t, label: COLLAB_TYPE_LABEL[t] })),
          ]}
        />
        <Select
          aria-label="Jenis organisasi"
          value={partnerKind}
          onValueChange={(v) => setPartnerKind(v as PartnerKind | "")}
          options={[
            { value: "", label: "Semua jenis" },
            ...PARTNER_KINDS.map((k) => ({ value: k, label: PARTNER_KIND_LABEL[k] })),
          ]}
        />
      </div>

      {list.isLoading ? (
        <div className="grid gap-5 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-xl" />
          ))}
        </div>
      ) : list.data?.length ? (
        <div className="grid gap-5 md:grid-cols-2">
          {list.data.map((m) => (
            <article
              key={m.id}
              className="flex flex-col rounded-xl bg-card p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-raised dark:border dark:border-hairline"
            >
              <div className="flex items-start gap-3.5">
                <OrgAvatar name={m.name} logoUrl={m.logoUrl} size="lg" />
                <div className="min-w-0 flex-1">
                  <h3 className="flex items-center gap-1.5 font-semibold text-ink">
                    <span className="min-w-0 truncate">{m.name}</span>
                    {m.verifiedAt ? (
                      <BadgeCheck
                        className="size-4 shrink-0 text-primary"
                        aria-label="Terverifikasi administratif"
                      />
                    ) : null}
                  </h3>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-ink-muted">
                    {m.partnerKind ? (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="size-3.5" aria-hidden="true" />{" "}
                        {PARTNER_KIND_LABEL[m.partnerKind]}
                      </span>
                    ) : null}
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5" aria-hidden="true" /> {m.city}
                    </span>
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-ink-muted">{m.description}</p>
              {m.supportOffered ? (
                <p className="mt-3 rounded-lg bg-canvas p-3 text-sm text-ink">{m.supportOffered}</p>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-1.5">
                {m.supportTypes.map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-lightsecondary px-2.5 py-1 text-xs font-semibold text-secondary"
                  >
                    {COLLAB_TYPE_LABEL[t]}
                  </span>
                ))}
              </div>
              <div className="mt-auto pt-5">
                <SendProposalDialog
                  receiver={{ id: m.id, name: m.name }}
                  needs={openNeeds.map((n) => ({ id: n.id, type: n.type, title: n.title }))}
                  trigger={
                    <Button className="w-full sm:w-auto" disabled={!published}>
                      <Send /> Kirim proposal
                    </Button>
                  }
                />
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Building2}
          title="Mitra tidak ditemukan"
          description="Ubah kata kunci atau filter jenis dukungan."
        />
      )}
    </>
  );
}
