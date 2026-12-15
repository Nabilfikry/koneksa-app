/** Aturan clean code server yang tidak dijaga TypeScript, Prettier, atau ESLint bawaan. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import ts from "typescript";
import { locate, moduleSources, nodesOf, sources, type SourceFile } from "./support/source.js";

const MAX_FILE_LINES = 550;
const MAX_FUNCTION_LINES = 120;

/** Data contoh dan titik masuk proses dikecualikan dari aturan log & ukuran. */
const isScript = (f: SourceFile) => f.path.startsWith("db/seed") || f.path === "main.ts";
const code = sources.filter((f) => !isScript(f));

const find = (files: SourceFile[], test: (n: ts.Node, f: SourceFile) => boolean) =>
  files.flatMap((f) =>
    nodesOf(f)
      .filter((n) => test(n, f))
      .map((n) => locate(f, n))
  );

/** Argumen pertama semua pemanggilan `<objek>.<method>(...)`. */
const firstArgs = (method: RegExp) =>
  moduleSources.flatMap((f) =>
    nodesOf(f)
      .filter(ts.isCallExpression)
      .filter((n) => method.test(n.expression.getText()))
      .map((n) => ({ at: locate(f, n), file: f.path, arg: n.arguments[0]?.getText() }))
  );

describe("Arsitektur: clean code (server)", () => {
  it("environment hanya dibaca di config/", () => {
    const files = code.filter((f) => !f.path.startsWith("config/"));
    assert.deepEqual(
      find(files, (n) => ts.isPropertyAccessExpression(n) && n.getText() === "process.env"),
      []
    );
  });

  it("log lewat Logger NestJS, bukan console", () => {
    assert.deepEqual(
      find(code, (n) => ts.isPropertyAccessExpression(n) && /^console\./.test(n.getText())),
      []
    );
  });

  it("tanpa `any` dan tanpa mematikan pemeriksaan tipe", () => {
    assert.deepEqual(
      find(code, (n) => n.kind === ts.SyntaxKind.AnyKeyword),
      []
    );
    const suppressed = code.filter((f) => /@ts-(ignore|nocheck|expect-error)/.test(f.text));
    assert.deepEqual(
      suppressed.map((f) => f.path),
      []
    );
  });

  it(`berkas maksimal ${MAX_FILE_LINES} baris dan fungsi maksimal ${MAX_FUNCTION_LINES} baris`, () => {
    const longFiles = code
      .filter((f) => f.text.split("\n").length > MAX_FILE_LINES)
      .map((f) => f.path);
    const longMethods = find(code, (n, f) => {
      if (!ts.isMethodDeclaration(n) || f.path.startsWith("config/")) return false;
      return n.getText().split("\n").length > MAX_FUNCTION_LINES;
    });
    assert.deepEqual([...longFiles, ...longMethods], []);
  });

  it("skema input Zod hanya ada di router, schema, shared/validation, dan config", () => {
    const allowed = /(\.router|\.schema)\.ts$|^shared\/validation\.ts$|^config\//;
    const violations = code
      .filter((f) => !allowed.test(f.path) && /\bz\.object\(/.test(f.text))
      .map((f) => f.path);
    assert.deepEqual(violations, []);
  });

  it("audit selalu ditulis dalam transaksi yang sama dengan mutasinya", () => {
    const calls = firstArgs(/\baudit\.record$/);
    assert.ok(calls.length > 0);
    assert.deepEqual(
      calls.filter((c) => c.arg !== "tx").map((c) => c.at),
      []
    );
  });

  it("notifikasi ikut transaksi peristiwanya; kecuali hook registrasi Better Auth", () => {
    const calls = firstArgs(/\bnotifications\.(toUsers|toStaff)$/);
    assert.ok(calls.length > 0);
    assert.deepEqual(
      calls.filter((c) => c.arg !== "tx" && c.file !== "modules/auth/auth.service.ts"),
      []
    );
  });

  it("pustaka infrastruktur hanya dipakai modul yang bertanggung jawab", () => {
    const owners: Record<string, RegExp> = {
      nodemailer: /^modules\/mail\//,
      postgres: /^db\//,
      "better-auth":
        /^(modules\/(auth|account)\/|app\.bootstrap\.ts|trpc\/trpc\.service\.ts|db\/seed)/,
    };
    const violations = sources.flatMap((f) =>
      f.external
        .filter((pkg) => {
          const owner = owners[pkg.split("/")[0]!];
          return owner && !owner.test(f.path);
        })
        .map((pkg) => `${f.path} -> ${pkg}`)
    );
    assert.deepEqual(violations, []);
  });
});
