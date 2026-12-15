/** Kepatuhan modular monolith: batas modul, arah dependensi, dan kepemilikan tabel. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import ts from "typescript";
import {
  locate,
  moduleNames,
  moduleOf,
  moduleSources,
  nodesOf,
  sources,
} from "./support/source.js";

/**
 * Dependensi antar modul yang disetujui. Menambah panah baru adalah keputusan arsitektur:
 * ubah peta ini secara sadar dalam PR yang sama.
 */
const ALLOWED_DEPENDENCIES: Record<string, string[]> = {
  account: ["audit"],
  audit: [],
  auth: ["account", "mail", "notification"],
  health: [],
  mail: [],
  media: [],
  monitoring: ["account", "audit", "notification", "organization", "partnership", "proposal"],
  notification: ["account"],
  organization: ["account", "audit", "media", "notification"],
  partnership: ["audit", "notification", "organization"],
  proposal: ["audit", "notification", "organization", "partnership"],
};

/** Perakit aplikasi: satu-satunya kode di luar modul yang boleh mengenal modul. */
const COMPOSITION_ROOT = [
  "app.bootstrap.ts",
  "app.module.ts",
  "trpc/trpc.module.ts",
  "trpc/trpc.service.ts",
];

describe("Arsitektur: modular monolith (server)", () => {
  it("setiap modul punya <nama>.module.ts dan antarmuka publik index.ts", () => {
    const paths = new Set(sources.map((f) => f.path));
    const missing = moduleNames.flatMap((m) =>
      [`modules/${m}/${m}.module.ts`, `modules/${m}/index.ts`].filter((p) => !paths.has(p))
    );
    assert.deepEqual(missing, []);
  });

  it("modul lain hanya diakses lewat index.ts", () => {
    const violations = sources.flatMap((f) =>
      f.internal
        .filter((t) => moduleOf(t) && moduleOf(t) !== moduleOf(f.path))
        .filter((t) => t !== `modules/${moduleOf(t)}/index.ts`)
        .map((t) => `${f.path} -> ${t}`)
    );
    assert.deepEqual(violations, []);
  });

  it("dependensi antar modul sama dengan peta yang disetujui dan tidak melingkar", () => {
    const actual = Object.fromEntries(
      moduleNames.map((m) => [
        m,
        [
          ...new Set(
            moduleSources
              .filter((f) => moduleOf(f.path) === m)
              .flatMap((f) => f.internal.map(moduleOf))
              .filter((d): d is string => d !== null && d !== m)
          ),
        ].sort(),
      ])
    );
    assert.deepEqual(actual, ALLOWED_DEPENDENCIES);

    const visit = (m: string, trail: string[]): void => {
      assert.ok(!trail.includes(m), `Dependensi melingkar: ${[...trail, m].join(" -> ")}`);
      for (const d of actual[m] ?? []) visit(d, [...trail, m]);
    };
    for (const m of moduleNames) visit(m, []);
  });

  it("kernel (shared, config, db, trpc) tidak mengenal modul domain", () => {
    const violations = sources
      .filter((f) => !moduleOf(f.path) && !COMPOSITION_ROOT.includes(f.path))
      // contract.ts hanya meneruskan tipe AppRouter dari perakit.
      .flatMap((f) => f.internal.filter(moduleOf).map((t) => `${f.path} -> ${t}`));
    assert.deepEqual(violations, []);
  });

  it("modul tidak mengimpor perakit aplikasi", () => {
    const violations = moduleSources.flatMap((f) =>
      f.internal.filter((t) => COMPOSITION_ROOT.includes(t)).map((t) => `${f.path} -> ${t}`)
    );
    assert.deepEqual(violations, []);
  });

  it("shared/ tidak bergantung pada lapisan lain; domain.ts tanpa dependensi (dibundel web)", () => {
    const shared = sources.filter((f) => f.path.startsWith("shared/"));
    const outside = shared.flatMap((f) =>
      f.internal.filter((t) => !t.startsWith("shared/")).map((t) => `${f.path} -> ${t}`)
    );
    assert.deepEqual(outside, []);
    const domain = shared.find((f) => f.path === "shared/domain.ts");
    assert.deepEqual([...domain!.internal, ...domain!.external], []);
  });

  it("tabel hanya dipakai modul pemiliknya (db/schema/<modul>.ts)", () => {
    const schemas = sources.filter(
      (f) => f.path.startsWith("db/schema/") && f.path !== "db/schema/index.ts"
    );
    const ownerOf = (p: string) => /^db\/schema\/(.+)\.ts$/.exec(p)?.[1];
    for (const s of schemas) {
      assert.ok(moduleNames.includes(ownerOf(s.path)!), `${s.path} tidak punya modul pemilik`);
    }
    const foreignImports = sources
      .filter((f) => !f.path.startsWith("db/"))
      .flatMap((f) =>
        f.internal
          .filter((t) => t.startsWith("db/schema/") && ownerOf(t) !== moduleOf(f.path))
          .map((t) => `${f.path} -> ${t}`)
      );
    assert.deepEqual(foreignImports, []);

    // `db.query.<tabel>` tidak butuh impor, jadi diperiksa terpisah.
    const tableOwner = new Map(
      schemas.flatMap((s) =>
        [...s.text.matchAll(/export const (\w+) = pgTable\(/g)].map((m) => [
          m[1]!,
          ownerOf(s.path)!,
        ])
      )
    );
    assert.ok(tableOwner.size > 0);
    const foreignQueries = sources.flatMap((f) =>
      [...f.text.matchAll(/\.query\s*\.(\w+)\s*\.find/g)]
        .filter((m) => tableOwner.get(m[1]!) !== moduleOf(f.path))
        .map((m) => `${f.path} -> db.query.${m[1]}`)
    );
    assert.deepEqual(foreignQueries, []);
  });

  it("status kemitraan & proposal hanya berubah setelah lolos state machine", () => {
    const guards: Record<string, RegExp> = {
      partnerships: /\bassertTransition\(/,
      proposals: /\bassertProposalTransition\(/,
    };
    const checked: string[] = [];
    const violations: string[] = [];
    for (const f of moduleSources) {
      for (const n of nodesOf(f)) {
        if (!ts.isMethodDeclaration(n)) continue;
        const body = n.getText();
        for (const [table, guard] of Object.entries(guards)) {
          const updates = body.matchAll(
            new RegExp(`\\.update\\(${table}\\)\\s*\\.set\\(\\{[^}]*\\bstatus\\b`, "g")
          );
          for (const u of updates) {
            checked.push(table);
            if (!guard.test(body.slice(0, u.index))) violations.push(locate(f, n));
          }
        }
      }
    }
    assert.deepEqual(new Set(checked), new Set(Object.keys(guards)));
    assert.deepEqual(violations, []);
  });
});
