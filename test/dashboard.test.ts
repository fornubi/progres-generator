import assert from "node:assert/strict";
import { test } from "node:test";
import { ringkas } from "../lib/dashboard.ts";
import type { Laporan, Shift } from "../lib/report.ts";

const l = (tanggal: string, shift: Shift, ...tugas: [string, number, number, number][]): Laporan => ({
  tanggal, shift, bagian: "", nama: "", kendala: "", link: "",
  tugas: tugas.map(([deskripsi, hari, dari, sampai]) => ({ kategori: "NIS", sub: "", deskripsi, hari, dari, sampai })),
});

test("ringkasan dashboard", () => {
  const r = ringkas(
    [
      l("2026-12-15", "pagi", ["A", 1, 0, 100], ["B", 1, 0, 50]),
      l("2026-12-15", "sore", ["A", 1, 0, 100], ["B", 1, 0, 25]),
      l("2026-12-16", "sore", ["a ", 1, 100, 100], ["C", 1, 100, 100]),
      l("2026-12-17", "pagi", ["B", 2, 25, 100]),
    ],
    "2026-12-14", "2026-12-17",
  );
  // "A" yang dilaporkan ulang di 100% tidak dihitung dua kali; target pagi bukan progres nyata.
  assert.deepEqual(r.perHari.map((d) => d.selesai), [0, 1, 1, 0]);
  assert.equal(r.selesai, 2);
  assert.deepEqual([r.hariLapor, r.hariLengkap], [3, 1]);
  assert.deepEqual(r.belum.map((t) => [t.deskripsi, t.hari, t.progres, t.tanggal]), [["B", 2, 25, "2026-12-17"]]);
  assert.deepEqual(r.kategori, [{ nama: "NIS", selesai: 2, total: 3 }]);
});
