import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import { Toaster } from "sonner";
import { themeInitScript } from "@/components/koneksa/ThemeToggle";
import { TRPCReactProvider } from "@/lib/trpc/client";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "KONEKSA — Kemitraan UMKM yang tercatat sampai hasilnya",
    template: "%s · KONEKSA",
  },
  description:
    "KONEKSA mencatat siklus kemitraan UMKM dan Mitra Industri: kebutuhan, proposal, kesepakatan dua pihak, progres, hingga hasil yang dipantau Pemerintah Daerah.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f6fa" },
    { media: "(prefers-color-scheme: dark)", color: "#111c2d" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      className={`${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <Script id="koneksa-theme" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
      </head>
      <body className="min-h-dvh bg-canvas font-sans text-ink antialiased">
        <TRPCReactProvider>
          {children}
          <Toaster richColors position="top-center" closeButton />
        </TRPCReactProvider>
      </body>
    </html>
  );
}
