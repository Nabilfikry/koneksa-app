"use client";

import { Ban, Check, Target } from "lucide-react";
import { ConfirmDialog } from "@/components/koneksa/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STEPS = [
  { key: "drafting", label: "Penyusunan" },
  { key: "awaiting_approval", label: "Persetujuan" },
  { key: "ongoing", label: "Berjalan" },
  { key: "completion_requested", label: "Konfirmasi" },
  { key: "completed", label: "Selesai" },
] as const;

export function Stepper({ status }: { status: string }) {
  if (status === "cancelled") {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-muted px-4 py-3 text-sm text-ink-muted">
        <Ban className="size-4" aria-hidden="true" /> Kemitraan dibatalkan sebelum berjalan.
      </div>
    );
  }
  const idx = STEPS.findIndex((s) => s.key === status);
  return (
    <ol className="flex items-center" aria-label="Tahapan kemitraan">
      {STEPS.map((s, i) => {
        const done = i < idx || status === "completed";
        const current = i === idx && status !== "completed";
        return (
          <li key={s.key} className={cn("flex items-center", i < STEPS.length - 1 && "flex-1")}>
            <div className="flex flex-col items-center gap-1.5">
              <span
                aria-current={current ? "step" : undefined}
                className={cn(
                  "flex size-8 items-center justify-center rounded-full text-xs font-bold transition",
                  done && "bg-success text-white",
                  current && "bg-primary text-white ring-4 ring-lightprimary",
                  !done && !current && "bg-muted text-ink-subtle"
                )}
              >
                {done ? <Check className="size-4" aria-hidden="true" /> : i + 1}
              </span>
              <span
                className={cn(
                  "hidden text-xs font-medium sm:block",
                  current ? "text-primary" : "text-ink-muted"
                )}
              >
                {s.label}
              </span>
            </div>
            {i < STEPS.length - 1 ? (
              <span
                className={cn(
                  "mx-1 mb-0 h-0.5 flex-1 rounded sm:mb-5",
                  i < idx || status === "completed" ? "bg-success" : "bg-muted"
                )}
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-ink-muted">{label}</span>
      <span className="font-semibold text-ink">{value}</span>
    </div>
  );
}

export function Info({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Target;
  label: string;
  value: string;
}) {
  return (
    <div className="flex gap-3 rounded-xl bg-canvas p-3.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-xs font-semibold text-ink-subtle">{label}</dt>
        <dd className="mt-0.5 text-sm whitespace-pre-line text-ink">{value}</dd>
      </div>
    </div>
  );
}

const boxTone = {
  primary: "bg-lightprimary",
  secondary: "bg-lightsecondary",
  success: "bg-lightsuccess",
  warning: "bg-lightwarning",
  error: "bg-lighterror",
  info: "bg-lightinfo",
} as const;
const iconTone = {
  primary: "bg-primary",
  secondary: "bg-secondary",
  success: "bg-success",
  warning: "bg-warning",
  error: "bg-error",
  info: "bg-info",
} as const;

export function ActionBox({
  tone,
  icon: Icon,
  title,
  text,
  children,
}: {
  tone: keyof typeof boxTone;
  icon: typeof Target;
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-xl p-4 sm:flex-row sm:items-center sm:p-5",
        boxTone[tone]
      )}
    >
      <span
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-full text-white",
          iconTone[tone]
        )}
      >
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink">{title}</p>
        <p className="mt-0.5 text-sm text-ink-muted">{text}</p>
      </div>
      {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
    </div>
  );
}

export function CancelButton({ onConfirm }: { onConfirm: (reason: string) => Promise<unknown> }) {
  return (
    <ConfirmDialog
      title="Batalkan kemitraan?"
      description="Pembatalan hanya dapat dilakukan sebelum kemitraan berjalan dan tidak dapat diurungkan."
      confirmLabel="Batalkan kemitraan"
      tone="destructive"
      reasonLabel="Alasan pembatalan"
      onConfirm={onConfirm}
      trigger={
        <Button variant="ghost" className="text-error hover:bg-lighterror hover:text-error">
          <Ban /> Batalkan
        </Button>
      }
    />
  );
}
