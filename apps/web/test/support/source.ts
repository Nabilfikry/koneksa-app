/** Pembaca kode sumber untuk tes arsitektur web. */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

const SRC = path.resolve(import.meta.dirname, "../../src");

export interface SourceFile {
  /** Path relatif terhadap src/, selalu memakai `/`. */
  path: string;
  text: string;
  /** Specifier impor seperti tertulis. */
  specifiers: string[];
  /** Impor `@/` dan relatif yang diarahkan ke path src/ tanpa ekstensi. */
  internal: string[];
}

export const sources: SourceFile[] = readdirSync(SRC, { recursive: true, encoding: "utf8" })
  .map((p) => p.replaceAll("\\", "/"))
  .filter((p) => /\.tsx?$/.test(p))
  .sort()
  .map((p) => {
    const text = readFileSync(path.join(SRC, p), "utf8");
    const specifiers = ts.preProcessFile(text).importedFiles.map((f) => f.fileName);
    const internal = specifiers.flatMap((s) => {
      if (s.startsWith("@/")) return [s.slice(2)];
      if (s.startsWith(".")) return [path.posix.join(path.posix.dirname(p), s)];
      return [];
    });
    return { path: p, text, specifiers, internal };
  });

export const moduleOf = (p: string) => /^modules\/([^/]+)\//.exec(p)?.[1] ?? null;
export const inLayer = (layer: string) => sources.filter((f) => f.path.startsWith(`${layer}/`));
export const isClient = (f: SourceFile) => /^"use client";/.test(f.text);
