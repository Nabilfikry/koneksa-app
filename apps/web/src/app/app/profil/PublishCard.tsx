"use client";

import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, CheckCircle2, Circle, ExternalLink, Globe, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { errorMessage } from "@/lib/errors";
import { formatDateId } from "@/lib/format";
import { useTRPC } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";
import { useHydratedQuery } from "@/lib/hydration";

/** FR-04.2: pemilik mengatur publikasi profil; syarat ditampilkan sebagai checklist. */
export function PublishCard({
  type,
  status,
  slug,
  emailVerified,
  descriptionOk,
  verifiedAt,
}: {
  type: "umkm" | "mitra";
  status: "draft" | "published";
  slug: string;
  emailVerified: boolean;
  descriptionOk: boolean;
  verifiedAt: Date | string | null;
}) {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const products = useHydratedQuery({
    ...trpc.product.list.queryOptions({ status: "active" }),
    enabled: type === "umkm",
  });
  const published = status === "published";

  const mutate = useMutation(
    trpc.organization.setPublished.mutationOptions({
      onSuccess: (r) => {
        toast.success(
          r.status === "published"
            ? "Profil dipublikasikan ke direktori."
            : "Profil dikembalikan ke draft."
        );
        // Status publikasi juga tampil dari cache auth.me (dashboard, Cari Mitra).
        qc.invalidateQueries({ queryKey: trpc.organization.pathKey() });
        qc.invalidateQueries({ queryKey: trpc.auth.pathKey() });
      },
      onError: (err) => toast.error(errorMessage(err)),
    })
  );

  const checks = [
    { ok: emailVerified, label: "Email terverifikasi", href: "/verifikasi-email" },
    { ok: descriptionOk, label: "Deskripsi minimal 20 karakter" },
    ...(type === "umkm"
      ? [
          {
            ok: (products.data?.length ?? 0) > 0,
            label: "Minimal satu produk aktif",
            href: "/app/produk",
          },
        ]
      : []),
  ];
  const ready = checks.every((c) => c.ok);

  return (
    <Card className="overflow-hidden">
      <div
        className={cn(
          "flex items-center gap-3 px-5 py-4",
          published ? "bg-lightsuccess" : "bg-lightwarning"
        )}
      >
        <span
          className={cn(
            "flex size-10 items-center justify-center rounded-full text-white",
            published ? "bg-success" : "bg-warning"
          )}
        >
          {published ? (
            <Globe className="size-5" aria-hidden="true" />
          ) : (
            <Lock className="size-5" aria-hidden="true" />
          )}
        </span>
        <div className="flex-1">
          <p className="font-semibold text-ink">{published ? "Terpublikasi" : "Draft"}</p>
          <p className="text-xs text-ink-muted">
            {published ? "Tampil di direktori publik" : "Hanya terlihat oleh Anda"}
          </p>
        </div>
        <Switch
          checked={published}
          disabled={mutate.isPending || (!published && !ready)}
          onCheckedChange={(v) => mutate.mutate({ published: v })}
          aria-label="Publikasikan profil"
        />
      </div>
      <CardContent className="flex flex-col gap-4">
        <ul className="flex flex-col gap-2.5">
          {checks.map((c) => (
            <li key={c.label} className="flex items-center gap-2.5 text-sm">
              {c.ok ? (
                <CheckCircle2 className="size-5 text-success" aria-hidden="true" />
              ) : (
                <Circle className="size-5 text-ink-subtle" aria-hidden="true" />
              )}
              <span className={c.ok ? "text-ink" : "text-ink-muted"}>{c.label}</span>
              {!c.ok && c.href ? (
                <Link
                  href={c.href}
                  className="ml-auto text-xs font-semibold text-primary hover:underline"
                >
                  Lengkapi
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
        <div className="rounded-xl bg-canvas p-3.5 text-sm">
          {verifiedAt ? (
            <p className="flex items-center gap-2 text-ink">
              <BadgeCheck className="size-4 text-primary" aria-hidden="true" /> Terverifikasi
              administratif sejak {formatDateId(verifiedAt)}
            </p>
          ) : (
            <p className="text-ink-muted">
              Belum terverifikasi.{" "}
              {published
                ? "Pemda akan meninjau profil Anda; badge terverifikasi muncul setelah disetujui."
                : "Publikasikan profil agar dapat ditinjau dan diverifikasi Pemda."}
            </p>
          )}
        </div>
        {published && type === "umkm" ? (
          <Button variant="outline" asChild>
            <Link href={`/umkm/${slug}`} target="_blank">
              Lihat profil publik <ExternalLink />
            </Link>
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
