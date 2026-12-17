import { redirect } from "next/navigation";
import { userAktif } from "@/lib/auth";
import { ringkas } from "@/lib/dashboard";
import { geserTanggal } from "@/lib/report";
import { laporanRentang } from "@/lib/reports-db";
import { sekarangWib } from "@/lib/waktu";
import { Dashboard } from "./dashboard";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await userAktif();
  if (!user) redirect("/masuk");

  const diminta = Number((await searchParams).hari);
  const hari = [7, 30, 90].includes(diminta) ? diminta : 30;
  const { tanggal: hariIni, shift } = sekarangWib();
  const dari = geserTanggal(hariIni, 1 - hari);
  const laporan = await laporanRentang(user.id, dari, hariIni);

  return (
    <Dashboard
      user={{ username: user.username, punyaKode: user.punyaKode }}
      hari={hari}
      hariIni={hariIni}
      shift={shift}
      terisi={laporan.filter((l) => l.tanggal === hariIni).map((l) => l.shift)}
      data={ringkas(laporan, dari, hariIni)}
    />
  );
}
