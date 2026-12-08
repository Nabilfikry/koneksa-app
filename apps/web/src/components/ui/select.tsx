"use client";

import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import { Select as SelectPrimitive } from "radix-ui";
import { fieldBase } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Radix Select tidak mengizinkan item bernilai "", jadi opsi kosong dipetakan ke sentinel ini. */
const EMPTY = "__empty__";

export type SelectOption = { value: string; label: React.ReactNode };

type SelectProps = {
  id?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: readonly SelectOption[];
  /**
   * Teks di field saat nilainya "". Bila diisi, teks ini yang tampil walau ada opsi bernilai ""
   * (mis. field filter berlabel "Kategori" dengan opsi reset "Semua kategori" di daftar).
   */
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  contentClassName?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

/** Dropdown bertema berbasis Radix Select: tampilan konsisten di semua browser, dapat diakses keyboard. */
function Select({
  id,
  value,
  onValueChange,
  options,
  placeholder,
  disabled,
  className,
  contentClassName,
  ...aria
}: SelectProps) {
  const hasEmptyOption = options.some((o) => o.value === "");
  const rootValue = value === "" ? (hasEmptyOption && !placeholder ? EMPTY : "") : value;

  return (
    <SelectPrimitive.Root
      value={rootValue}
      onValueChange={(v) => onValueChange(v === EMPTY ? "" : v)}
      disabled={disabled}
    >
      <SelectPrimitive.Trigger
        id={id}
        data-slot="select"
        className={cn(
          fieldBase,
          "group flex h-11 cursor-pointer items-center justify-between gap-2 py-2 text-left data-[placeholder]:text-ink-subtle data-[state=open]:border-primary data-[state=open]:ring-[3px] data-[state=open]:ring-primary/15 [&>span]:truncate",
          className
        )}
        {...aria}
      >
        <SelectPrimitive.Value placeholder={placeholder ?? "Pilih…"} />
        <SelectPrimitive.Icon asChild>
          <ChevronDown
            aria-hidden="true"
            className="size-4 shrink-0 text-ink-subtle transition-transform duration-200 group-data-[state=open]:rotate-180"
          />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          className={cn(
            "relative z-50 max-h-[min(20rem,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] origin-[var(--radix-select-content-transform-origin)] overflow-hidden rounded-xl border border-hairline bg-popover text-popover-foreground shadow-raised",
            "data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
            contentClassName
          )}
        >
          <SelectPrimitive.Viewport className="p-1.5">
            {options.map((o) => (
              <SelectPrimitive.Item
                key={o.value || EMPTY}
                value={o.value === "" ? EMPTY : o.value}
                className="relative flex w-full cursor-pointer items-center rounded-lg py-2 pr-8 pl-2.5 text-sm outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[state=checked]:font-semibold"
              >
                <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator className="absolute right-2.5 inline-flex items-center">
                  <Check aria-hidden="true" className="size-4 text-primary" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

export { Select };
