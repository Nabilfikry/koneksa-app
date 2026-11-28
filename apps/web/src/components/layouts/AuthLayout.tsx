import Link from "next/link";
import type { ReactNode } from "react";
import { KoneksaLogo } from "@/components/KoneksaLogo";
import { EvaluationHeaderBar } from "@/components/EvaluationHeaderBar";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-primary-50/60 via-canvas to-canvas text-ink">
      <EvaluationHeaderBar />

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6">
        <div className="mb-5 flex flex-col items-center">
          <Link
            href="/"
            className="rounded-md focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none"
          >
            <KoneksaLogo size="md" />
          </Link>
        </div>

        <div className="w-full max-w-lg">{children}</div>

        <div className="mt-6 flex items-center gap-3 text-xs text-ink-muted">
          <Link
            href="/"
            className="font-medium text-primary-600 transition hover:text-primary-700 hover:underline"
          >
            &larr; Kembali ke Beranda
          </Link>
          <span aria-hidden="true">&middot;</span>
          <span>Koneksa Kota Bandung</span>
        </div>
      </main>
    </div>
  );
}
