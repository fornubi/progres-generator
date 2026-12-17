// Logika murni laporan: tipe, format teks, lanjutan tugas, dan pembersihan input.

export type Shift = "pagi" | "sore";

export type Tugas = {
  kategori: string;
  sub: string;
  deskripsi: string;
  hari: number;
  dari: number;
  sampai: number;
};

export type Laporan = {
  tanggal: string; // YYYY-MM-DD
  shift: Shift;
  bagian: string;
  nama: string;
  tugas: Tugas[];
  kendala: string;
  link: string;
};

export const tugasBaru = (): Tugas => ({
  kategori: "",
  sub: "",
  deskripsi: "",
  hari: 1,
  dari: 0,
  sampai: 100,
});

export const tugasTerisi = (t: Tugas) =>
  Boolean(t.kategori.trim() || t.sub.trim() || t.deskripsi.trim());

export const formatTanggal = (iso: string) => iso.split("-").reverse().join("-");

/** Pagi menulis target sebagai rentang. Sore menulis hasil, jadi yang selesai cukup [100%]. */
export function formatProgres(t: Tugas, shift: Shift) {
  if (t.dari === t.sampai || (shift === "sore" && t.sampai === 100)) return `[${t.sampai}%]`;
  return `[${t.dari}-${t.sampai}%]`;
}

export function formatTugas(t: Tugas, shift: Shift) {
  const label = [t.kategori, t.sub]
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => `[${s}]`)
    .join("");
  return ["*", label, t.deskripsi.trim(), `#${t.hari}`, formatProgres(t, shift)]
    .filter(Boolean)
    .join(" ");
}

export function formatLaporan(l: Laporan) {
  const baris = [
    l.shift.toUpperCase(),
    `Bagian\t: ${l.bagian.trim()}`,
    `Nama\t: ${l.nama.trim()}`,
    `Tanggal\t: ${formatTanggal(l.tanggal)}`,
    "",
    "Tugas\t:",
    ...l.tugas.filter(tugasTerisi).map((t) => formatTugas(t, l.shift)),
    "",
    "Kendala",
    l.kendala.trim() || "-",
  ];
  if (l.shift === "pagi") baris.push("");
  baris.push("Link Pendukung");
  if (l.link.trim()) baris.push(l.link.trim());
  return baris.join("\n");
}

/** Tugas awal untuk laporan baru, diambil dari laporan terakhir sebelum laporan itu. */
export function lanjutkanTugas(sumber: Laporan, tanggal: string): Tugas[] {
  // Sore di hari yang sama melaporkan rencana paginya.
  if (sumber.tanggal === tanggal) return sumber.tugas.map((t) => ({ ...t }));
  // Hari berikutnya: yang belum selesai lanjut dengan nomor hari bertambah.
  // Laporan pagi hanya berisi target, jadi progres nyatanya masih di titik awal.
  return sumber.tugas
    .map((t) => ({ t, nyata: sumber.shift === "sore" ? t.sampai : t.dari }))
    .filter(({ nyata }) => nyata < 100)
    .map(({ t, nyata }) => ({ ...t, hari: t.hari + 1, dari: nyata, sampai: 100 }));
}

export const isShift = (v: unknown): v is Shift => v === "pagi" || v === "sore";

export function isTanggal(v: unknown): v is string {
  if (typeof v !== "string" || !/^[12]\d{3}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
}

export function geserTanggal(iso: string, hari: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + hari);
  return d.toISOString().slice(0, 10);
}

const teks = (v: unknown, maks: number) => (typeof v === "string" ? v.trim().slice(0, maks) : "");
const sebaris = (v: unknown, maks: number) => teks(v, maks).replace(/\s+/g, " ");
const angka = (v: unknown, min: number, maks: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(maks, Math.max(min, n)) : min;
};

/** Membersihkan data dari browser. Mengembalikan null kalau tanggal atau shift tidak sah. */
export function bersihkanLaporan(input: unknown): Laporan | null {
  if (typeof input !== "object" || input === null) return null;
  const l = input as Record<string, unknown>;
  if (!isTanggal(l.tanggal) || !isShift(l.shift)) return null;
  const daftar = Array.isArray(l.tugas) ? l.tugas.slice(0, 100) : [];
  return {
    tanggal: l.tanggal,
    shift: l.shift,
    bagian: sebaris(l.bagian, 60),
    nama: sebaris(l.nama, 60),
    kendala: teks(l.kendala, 4000),
    link: teks(l.link, 4000),
    tugas: daftar
      .filter((t): t is Record<string, unknown> => typeof t === "object" && t !== null)
      .map((t) => {
        const sampai = angka(t.sampai, 0, 100);
        return {
          kategori: sebaris(t.kategori, 60),
          sub: sebaris(t.sub, 60),
          deskripsi: sebaris(t.deskripsi, 300),
          hari: angka(t.hari, 1, 999),
          dari: Math.min(angka(t.dari, 0, 100), sampai),
          sampai,
        };
      })
      .filter(tugasTerisi),
  };
}
