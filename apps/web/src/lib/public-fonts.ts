import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { cn } from "@/lib/utils";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});
const body = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });

/** Variabel font halaman publik; dipakai bersama kelas `.public-surface`. */
export const publicFonts = cn(display.variable, body.variable);
