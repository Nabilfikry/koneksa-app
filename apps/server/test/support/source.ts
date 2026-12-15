/** Pembaca kode sumber untuk tes arsitektur (tes dijalankan dari apps/server). */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

const SRC = path.resolve(process.cwd(), "src");

export interface SourceFile {
  /** Path relatif terhadap src/, selalu memakai `/`. */
  path: string;
  text: string;
  /** Impor & re-ekspor relatif yang sudah diarahkan ke path src/ (berakhiran .ts). */
  internal: string[];
  /** Paket npm atau `node:*`. */
  external: string[];
}

export const sources: SourceFile[] = readdirSync(SRC, { recursive: true, encoding: "utf8" })
  .map((p) => p.replaceAll("\\", "/"))
  .filter((p) => p.endsWith(".ts"))
  .sort()
  .map((p) => {
    const text = readFileSync(path.join(SRC, p), "utf8");
    const specifiers = ts.preProcessFile(text).importedFiles.map((f) => f.fileName);
    return {
      path: p,
      text,
      internal: specifiers
        .filter((s) => s.startsWith("."))
        .map((s) => path.posix.join(path.posix.dirname(p), s).replace(/\.js$/, ".ts")),
      external: specifiers.filter((s) => !s.startsWith(".")),
    };
  });

export const moduleOf = (p: string) => /^modules\/([^/]+)\//.exec(p)?.[1] ?? null;
export const moduleNames = [...new Set(sources.map((f) => moduleOf(f.path)))].filter(
  (m): m is string => m !== null
);
export const moduleSources = sources.filter((f) => moduleOf(f.path));

/** Semua node TypeScript dalam satu berkas, untuk aturan yang tidak cukup dengan impor. */
export function nodesOf(file: SourceFile): ts.Node[] {
  const out: ts.Node[] = [];
  const visit = (n: ts.Node) => {
    out.push(n);
    n.forEachChild(visit);
  };
  visit(ts.createSourceFile(file.path, file.text, ts.ScriptTarget.Latest, true));
  return out;
}

/** Nomor baris 1-based untuk pesan pelanggaran. */
export function locate(file: SourceFile, node: ts.Node): string {
  const { line } = node.getSourceFile().getLineAndCharacterOfPosition(node.getStart());
  return `${file.path}:${line + 1}`;
}
