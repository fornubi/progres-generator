import assert from "node:assert/strict";
import { test } from "node:test";
import { bersihkanLaporan, formatLaporan, isTanggal, lanjutkanTugas, type Laporan } from "../lib/report.ts";

const t = (kategori: string, sub: string, deskripsi: string, hari: number, dari: number, sampai: number) =>
  ({ kategori, sub, deskripsi, hari, dari, sampai });
const dasar = { tanggal: "2026-12-17", bagian: "DEV/OPR", nama: "Triee", kendala: "" };

const pagi: Laporan = {
  ...dasar, shift: "pagi", link: "",
  tugas: [t("NIS", "Convert", "KANu", 2, 50, 100), t("Network", "Astinet", "NJRMPATI,Registrasi", 2, 50, 100)],
};
const sore: Laporan = {
  ...dasar, shift: "sore",
  link: "NIS KANu 192.168.113.224\nNIS ANJ 192.168.113.225\nNISPro CNI Pro.citiconindonesia.com",
  tugas: [
    t("NIS", "Convert", "KANu", 2, 50, 100),
    t("NIS", "Convert", "ANJ", 1, 0, 25),
    t("NISPro", "Trace Produksi", "CNI, perubahan script", 1, 0, 100),
    t("Network", "SD-WAN", "CNI, Penambahan link vlan Pabrik-sby", 1, 0, 100),
    t("Network", "Astinet", "NJRMPATI,Registrasi", 2, 50, 100),
  ],
};

test("format pagi sesuai contoh", () => {
  assert.equal(formatLaporan(pagi), `PAGI
Bagian\t: DEV/OPR
Nama\t: Triee
Tanggal\t: 17-12-2026

Tugas\t:
* [NIS][Convert] KANu #2 [50-100%]
* [Network][Astinet] NJRMPATI,Registrasi #2 [50-100%]

Kendala
-

Link Pendukung`);
});

test("format sore sesuai contoh", () => {
  assert.equal(formatLaporan(sore), `SORE
Bagian\t: DEV/OPR
Nama\t: Triee
Tanggal\t: 17-12-2026

Tugas\t:
* [NIS][Convert] KANu #2 [100%]
* [NIS][Convert] ANJ #1 [0-25%]
* [NISPro][Trace Produksi] CNI, perubahan script #1 [100%]
* [Network][SD-WAN] CNI, Penambahan link vlan Pabrik-sby #1 [100%]
* [Network][Astinet] NJRMPATI,Registrasi #2 [100%]

Kendala
-
Link Pendukung
NIS KANu 192.168.113.224
NIS ANJ 192.168.113.225
NISPro CNI Pro.citiconindonesia.com`);
});

test("lanjutan tugas", () => {
  assert.deepEqual(lanjutkanTugas(pagi, "2026-12-17"), pagi.tugas);
  assert.deepEqual(lanjutkanTugas(sore, "2026-12-18"), [t("NIS", "Convert", "ANJ", 2, 25, 100)]);
  assert.deepEqual(lanjutkanTugas(pagi, "2026-12-18")[0], t("NIS", "Convert", "KANu", 3, 50, 100));
});

test("input dibersihkan", () => {
  assert.equal(isTanggal("2026-02-30"), false);
  assert.equal(bersihkanLaporan({ ...pagi, shift: "malam" }), null);
  const l = bersihkanLaporan({ ...pagi, tugas: [t("a\nb", "", "", -1, 90, 20), t("", " ", "", 1, 0, 100), null] });
  assert.deepEqual(l?.tugas, [t("a b", "", "", 1, 20, 20)]);
});
