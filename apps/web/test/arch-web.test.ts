/** Kepatuhan arsitektur web: batas modul fitur, rute tipis, dan satu pintu ke tRPC. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { inLayer, isClient, moduleOf, sources } from "./support/source";

/**
 * Dependensi antar modul fitur yang disetujui. Arahnya mengikuti modul server; `dashboard`,
 * `landing`, `monitoring`, dan `shell` adalah penyusun tampilan sehingga tidak diimpor modul lain.
 */
const ALLOWED_DEPENDENCIES: Record<string, string[]> = {
  auth: [],
  dashboard: ["partnership", "proposal"],
  landing: ["organization"],
  media: [],
  monitoring: ["partnership"],
  notification: [],
  organization: ["media"],
  partnership: [],
  proposal: ["organization"],
  shell: ["notification"],
};

/** AGENTS.md 2.1: pustaka runtime yang diizinkan PM. */
const ALLOWED_PACKAGES = [
  "@tanstack/react-query",
  "@tanstack/react-table",
  "@trpc/client",
  "@trpc/server",
  "@trpc/tanstack-react-query",
  "better-auth",
  "class-variance-authority",
  "clsx",
  "lucide-react",
  "motion",
  "next",
  "radix-ui",
  "react",
  "react-day-picker",
  "react-dom",
  "recharts",
  "server",
  "sonner",
  "superjson",
  "tailwind-merge",
  "zod",
];

const MAX_FILE_LINES = 600;
const MAX_ROUTE_LINES = 80;

const modules = inLayer("modules");
const moduleNames = [...new Set(modules.map((f) => moduleOf(f.path)!))];

describe("Arsitektur: modul fitur (web)", () => {
  it("modul lain hanya diakses lewat berkas di akar modul; subfolder bersifat privat", () => {
    const violations = sources.flatMap((f) =>
      f.internal
        .filter((t) => moduleOf(t) && moduleOf(t) !== moduleOf(f.path))
        .filter((t) => t.split("/").length !== 3)
        .map((t) => `${f.path} -> ${t}`)
    );
    assert.deepEqual(violations, []);
  });

  it("impor di dalam modul relatif, impor antar modul memakai @/modules", () => {
    const violations = modules.flatMap((f) =>
      f.specifiers
        .filter((s) => {
          if (s.startsWith("@/modules/")) return moduleOf(s.slice(2)) === moduleOf(f.path);
          if (!s.startsWith(".")) return false;
          return moduleOf(path.posix.join(path.posix.dirname(f.path), s)) !== moduleOf(f.path);
        })
        .map((s) => `${f.path} -> ${s}`)
    );
    assert.deepEqual(violations, []);
  });

  it("dependensi antar modul sama dengan peta yang disetujui dan tidak melingkar", () => {
    const actual = Object.fromEntries(
      moduleNames.map((m) => {
        const deps = modules
          .filter((f) => moduleOf(f.path) === m)
          .flatMap((f) => f.internal.map(moduleOf))
          .filter((d): d is string => d !== null && d !== m);
        return [m, [...new Set(deps)].sort()];
      })
    );
    assert.deepEqual(actual, ALLOWED_DEPENDENCIES);

    const visit = (m: string, trail: string[]): void => {
      assert.ok(!trail.includes(m), `Dependensi melingkar: ${[...trail, m].join(" -> ")}`);
      for (const d of actual[m] ?? []) visit(d, [...trail, m]);
    };
    for (const m of moduleNames) visit(m, []);
  });

  it("arah lapisan: app -> modules -> components -> lib", () => {
    const forbidden: Record<string, RegExp> = {
      modules: /^app\//,
      components: /^(app|modules)\//,
      "components/ui": /^(app|modules|components\/koneksa)\//,
      lib: /^(app|modules|components)\//,
    };
    const violations = Object.entries(forbidden).flatMap(([layer, rule]) =>
      inLayer(layer).flatMap((f) =>
        f.internal.filter((t) => rule.test(t)).map((t) => `${f.path} -> ${t}`)
      )
    );
    assert.deepEqual(violations, []);
  });
});

describe("Arsitektur: rute Next.js tipis", () => {
  it("app/ hanya berisi berkas khusus Next.js", () => {
    const special = /\/(page|layout|loading|not-found|error|global-error|template|route)\.tsx?$/;
    const violations = inLayer("app").filter((f) => !special.test(f.path));
    assert.deepEqual(
      violations.map((f) => f.path),
      []
    );
  });

  it(`page.tsx adalah server component tanpa query client, maksimal ${MAX_ROUTE_LINES} baris`, () => {
    const violations = inLayer("app")
      .filter((f) => f.path.endsWith("/page.tsx"))
      .filter(
        (f) =>
          isClient(f) ||
          /\buse(Query|Mutation|TRPC)\(/.test(f.text) ||
          f.text.split("\n").length > MAX_ROUTE_LINES
      );
    assert.deepEqual(
      violations.map((f) => f.path),
      []
    );
  });

  it("setiap halaman area login punya loading.tsx di segmennya atau di induknya", () => {
    const paths = new Set(sources.map((f) => f.path));
    const violations = [...paths].filter((p) => {
      if (!/^app\/(app|pemda)\/.*page\.tsx$/.test(p)) return false;
      let dir = path.posix.dirname(p);
      while (dir !== "app") {
        if (paths.has(`${dir}/loading.tsx`)) return false;
        dir = path.posix.dirname(dir);
      }
      return true;
    });
    assert.deepEqual(violations, []);
  });
});

describe("Arsitektur: satu pintu ke antarmuka publik server", () => {
  it("paket server hanya diimpor lib/ dan hanya lewat server/contract", () => {
    const violations = sources.flatMap((f) =>
      f.specifiers
        .filter((s) => s === "server" || s.startsWith("server/") || s.includes("apps/server"))
        .filter((s) => s !== "server/contract" || !f.path.startsWith("lib/"))
        .map((s) => `${f.path} -> ${s}`)
    );
    assert.deepEqual(violations, []);
  });

  it("klien tRPC hanya dibuat di lib/trpc dan tidak ada fetch manual", () => {
    const transport = /^(lib\/trpc\/|lib\/proxy\.ts$)/;
    const violations = sources
      .filter((f) => !transport.test(f.path))
      .filter((f) => /createTRPCClient|httpBatchLink|(?<![.\w])fetch\(/.test(f.text));
    assert.deepEqual(
      violations.map((f) => f.path),
      []
    );
  });

  it("client component tidak mengimpor kode khusus server", () => {
    const serverOnly = new Set(
      sources
        .filter((f) => f.specifiers.includes("server-only"))
        .map((f) => f.path.replace(/\.tsx?$/, ""))
    );
    assert.ok(serverOnly.size > 0);
    const violations = sources
      .filter(isClient)
      .flatMap((f) => f.internal.filter((t) => serverOnly.has(t)).map((t) => `${f.path} -> ${t}`));
    assert.deepEqual(violations, []);
  });
});

describe("Arsitektur: clean code (web)", () => {
  it(`tanpa any, @ts-ignore, atau console; berkas maksimal ${MAX_FILE_LINES} baris`, () => {
    const violations = sources.flatMap((f) => [
      ...(/(:|\bas|<)\s*any\b/.test(f.text) ? [`${f.path}: any`] : []),
      ...(/@ts-(ignore|nocheck|expect-error)/.test(f.text) ? [`${f.path}: @ts-*`] : []),
      ...(/\bconsole\.\w+\(/.test(f.text) ? [`${f.path}: console`] : []),
      ...(f.text.split("\n").length > MAX_FILE_LINES ? [`${f.path}: terlalu panjang`] : []),
    ]);
    assert.deepEqual(violations, []);
  });

  it("dependensi runtime tidak keluar dari whitelist AGENTS.md", () => {
    const pkg = JSON.parse(
      readFileSync(path.resolve(import.meta.dirname, "../package.json"), "utf8")
    ) as { dependencies: Record<string, string> };
    const extra = Object.keys(pkg.dependencies).filter((d) => !ALLOWED_PACKAGES.includes(d));
    assert.deepEqual(extra, []);
  });
});
