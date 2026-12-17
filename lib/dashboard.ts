import { geserTanggal, type Laporan, type Tugas } from "./report.ts";

export type TugasBerjalan = Pick<Tugas, "kategori" | "sub" | "deskripsi" | "hari"> & {
  progres: number;
  tanggal: string;
  shift: Laporan["shift"];
};

export type Ringkasan = {
  perHari: { tanggal: string; selesai: number }[];
  selesai: number;
  hariLapor: number;
  hariLengkap: number;
  belum: TugasBerjalan[];
  kategori: { nama: string; selesai: number; total: number }[];
};

const kunci = (t: Tugas) =>
  [t.kategori, t.sub, t.deskripsi].map((s) => s.trim().toLowerCase()).join("|");

/**
 * Merangkum laporan dari tanggal `dari` sampai `sampai`. Laporan harus urut dari yang paling lama.
 * Tugas dikenali dari kategori, subkategori, dan deskripsinya.
 */
export function ringkas(laporan: Laporan[], dari: string, sampai: string): Ringkasan {
  const perHari = new Map<string, number>();
  for (let t = dari; t <= sampai; t = geserTanggal(t, 1)) perHari.set(t, 0);

  const shiftPerHari = new Map<string, number>();
  const terakhir = new Map<string, TugasBerjalan>();
  let selesai = 0;

  for (const l of laporan) {
    shiftPerHari.set(l.tanggal, (shiftPerHari.get(l.tanggal) ?? 0) + 1);
    for (const t of l.tugas) {
      const k = kunci(t);
      // Laporan pagi berisi target, jadi progres nyatanya masih di titik awal.
      const progres = l.shift === "sore" ? t.sampai : t.dari;
      const sudah = terakhir.get(k)?.progres === 100;
      if (l.shift === "sore" && progres === 100 && (t.dari < 100 || !sudah)) {
        selesai++;
        perHari.set(l.tanggal, (perHari.get(l.tanggal) ?? 0) + 1);
      }
      terakhir.set(k, {
        kategori: t.kategori, sub: t.sub, deskripsi: t.deskripsi, hari: t.hari,
        progres, tanggal: l.tanggal, shift: l.shift,
      });
    }
  }

  const kategori = new Map<string, { nama: string; selesai: number; total: number }>();
  for (const t of terakhir.values()) {
    const nama = t.kategori.trim() || "Tanpa kategori";
    const k = kategori.get(nama.toLowerCase()) ?? { nama, selesai: 0, total: 0 };
    k.total++;
    if (t.progres === 100) k.selesai++;
    kategori.set(nama.toLowerCase(), k);
  }

  return {
    perHari: [...perHari].map(([tanggal, n]) => ({ tanggal, selesai: n })),
    selesai,
    hariLapor: shiftPerHari.size,
    hariLengkap: [...shiftPerHari.values()].filter((n) => n === 2).length,
    belum: [...terakhir.values()].filter((t) => t.progres < 100).sort((a, b) => b.hari - a.hari),
    kategori: [...kategori.values()].sort((a, b) => b.total - a.total),
  };
}
