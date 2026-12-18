import { redirect } from "next/navigation";
import { userAktif } from "@/lib/auth";
import { isShift, isTanggal, lanjutkanTugas, tugasBaru, type Laporan } from "@/lib/report";
import { ambilLaporan, daftarLaporan, laporanSebelumnya } from "@/lib/reports-db";
import { sekarangWib } from "@/lib/waktu";
import { Editor } from "./editor";

const unik = (daftar: string[], maks: number) =>
  [...new Set(daftar.map((s) => s.trim()).filter(Boolean))].slice(0, maks);

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await userAktif();
  if (!user) redirect("/masuk");

  const q = await searchParams;
  const kini = sekarangWib();
  const tanggal = isTanggal(q.tanggal) ? q.tanggal : kini.tanggal;
  const shift = isShift(q.shift) ? q.shift : kini.shift;

  const [tersimpan, sebelumnya, riwayat] = await Promise.all([
    ambilLaporan(user.id, tanggal, shift),
    laporanSebelumnya(user.id, tanggal, shift),
    daftarLaporan(user.id),
  ]);

  const lanjutan = !tersimpan && sebelumnya ? lanjutkanTugas(sebelumnya, tanggal) : [];
  const hariSama = sebelumnya?.tanggal === tanggal ? sebelumnya : null;
  const awal: Laporan = tersimpan ?? {
    tanggal,
    shift,
    bagian: user.bagian,
    nama: user.nama,
    tugas: lanjutan.length ? lanjutan : [tugasBaru()],
    kendala: hariSama?.kendala ?? "",
    link: hariSama?.link ?? "",
  };

  const tugasLama = riwayat.flatMap((l) => l.tugas);
  return (
    <Editor
      key={`${tanggal}-${shift}`}
      tampilan={q.tampilan === "kanban" ? "kanban" : "daftar"}
      awal={awal}
      tersimpan={Boolean(tersimpan)}
      sumber={
        lanjutan.length && sebelumnya
          ? { tanggal: sebelumnya.tanggal, shift: sebelumnya.shift }
          : null
      }
      hariIni={kini.tanggal}
      user={{ username: user.username, punyaKode: user.punyaKode }}
      riwayat={riwayat.map((l) => ({ tanggal: l.tanggal, shift: l.shift, jumlah: l.tugas.length }))}
      saran={{
        kategori: unik(tugasLama.map((t) => t.kategori), 40),
        sub: unik(tugasLama.map((t) => t.sub), 60),
        deskripsi: unik(tugasLama.map((t) => t.deskripsi), 80),
        link: unik(riwayat.flatMap((l) => l.link.split("\n")), 8),
      }}
    />
  );
}
