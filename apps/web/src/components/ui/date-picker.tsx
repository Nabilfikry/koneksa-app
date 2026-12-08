"use client";

import * as React from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { DayPicker } from "react-day-picker";
import { id as localeId } from "react-day-picker/locale";
import { fieldBase } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** "YYYY-MM-DD" -> Date lokal (tanpa geser zona waktu). */
function parseIsoDate(value: string): Date | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return undefined;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? undefined : d;
}

/** Date lokal -> "YYYY-MM-DD", format yang sama dengan <input type="date">. */
function toIsoDate(date: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

const displayFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

type DatePickerProps = {
  id?: string;
  /** Tanggal dalam format "YYYY-MM-DD", atau "" bila kosong. */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Tampilkan tombol hapus di dalam field (untuk filter opsional). */
  clearable?: boolean;
  className?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

/** Pemilih tanggal bertema (Radix Popover + react-day-picker), pengganti <input type="date">. */
function DatePicker({
  id,
  value,
  onChange,
  placeholder = "Pilih tanggal",
  disabled,
  clearable,
  className,
  ...aria
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const selected = parseIsoDate(value);
  const [month, setMonth] = React.useState<Date>(selected ?? new Date());

  const pick = (date: Date | undefined) => {
    onChange(date ? toIsoDate(date) : "");
    setOpen(false);
  };

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (next) setMonth(selected ?? new Date());
        setOpen(next);
      }}
    >
      <div className={cn("relative", className)}>
        <PopoverPrimitive.Trigger
          id={id}
          type="button"
          disabled={disabled}
          data-slot="date-picker"
          data-empty={!selected || undefined}
          className={cn(
            fieldBase,
            "group flex h-11 cursor-pointer items-center gap-2.5 py-2 text-left data-[empty]:text-ink-subtle data-[state=open]:border-primary data-[state=open]:ring-[3px] data-[state=open]:ring-primary/15",
            clearable && selected ? "pr-10" : null
          )}
          {...aria}
        >
          <CalendarDays
            aria-hidden="true"
            className="size-4 shrink-0 text-ink-subtle transition-colors group-hover:text-primary group-data-[state=open]:text-primary"
          />
          <span className="truncate">
            {selected ? displayFormat.format(selected) : placeholder}
          </span>
        </PopoverPrimitive.Trigger>
        {clearable && selected && !disabled ? (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label={`Hapus ${aria["aria-label"] ?? "tanggal"}`}
            className="absolute top-1/2 right-2.5 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-ink-subtle transition-colors hover:bg-accent hover:text-primary focus-visible:ring-[3px] focus-visible:ring-primary/25 focus-visible:outline-none"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-50 origin-[var(--radix-popover-content-transform-origin)] rounded-xl border border-hairline bg-popover p-3 text-popover-foreground shadow-raised outline-none data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <DayPicker
            mode="single"
            locale={localeId}
            weekStartsOn={1}
            selected={selected}
            onSelect={pick}
            month={month}
            onMonthChange={setMonth}
            showOutsideDays
            autoFocus
            classNames={{
              root: "w-fit",
              months: "relative flex flex-col",
              month: "flex flex-col gap-2",
              month_caption: "flex h-8 items-center justify-center px-9",
              caption_label: "text-sm font-semibold text-ink capitalize",
              nav: "absolute inset-x-0 top-0 z-10 flex items-center justify-between",
              button_previous:
                "inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-accent hover:text-primary focus-visible:ring-[3px] focus-visible:ring-primary/25 focus-visible:outline-none disabled:opacity-40",
              button_next:
                "inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-accent hover:text-primary focus-visible:ring-[3px] focus-visible:ring-primary/25 focus-visible:outline-none disabled:opacity-40",
              month_grid: "border-collapse",
              weekdays: "flex",
              weekday: "w-9 pb-1 text-center text-xs font-medium text-ink-subtle capitalize",
              week: "mt-0.5 flex",
              day: "group/day size-9 p-0 text-center text-sm",
              day_button:
                "inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-ink transition-colors hover:bg-accent hover:text-primary focus-visible:ring-[3px] focus-visible:ring-primary/25 focus-visible:outline-none",
              today: "[&>button]:font-bold [&>button]:text-primary",
              selected:
                "[&>button]:bg-primary [&>button]:font-semibold [&>button]:text-primary-foreground [&>button]:hover:bg-primary [&>button]:hover:text-primary-foreground",
              outside: "[&>button]:text-ink-subtle/50",
              disabled: "[&>button]:pointer-events-none [&>button]:opacity-40",
              hidden: "invisible",
            }}
            components={{
              Chevron: ({ orientation, className: c }) =>
                orientation === "left" ? (
                  <ChevronLeft className={cn("size-4", c)} aria-hidden="true" />
                ) : (
                  <ChevronRight className={cn("size-4", c)} aria-hidden="true" />
                ),
            }}
          />
          <div className="mt-2 flex items-center justify-between border-t border-hairline pt-2">
            <button
              type="button"
              onClick={() => pick(undefined)}
              className="rounded-md px-2 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-accent hover:text-primary focus-visible:ring-[3px] focus-visible:ring-primary/25 focus-visible:outline-none"
            >
              Hapus
            </button>
            <button
              type="button"
              onClick={() => pick(new Date())}
              className="rounded-md px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-primary/25 focus-visible:outline-none"
            >
              Hari ini
            </button>
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

export { DatePicker };
