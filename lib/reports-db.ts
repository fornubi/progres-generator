import "server-only";
import { db } from "./db";
import type { Laporan, Shift } from "./report";

/** Laporan terbaru milik user, urut dari yang paling baru. */
export async function daftarLaporan(userId: number, batas = 60): Promise<Laporan[]> {
  const sql = await db();
  return (await sql`
    SELECT tanggal::text AS tanggal, shift, bagian, nama, tugas, kendala, link
    FROM reports WHERE user_id = ${userId}
    ORDER BY reports.tanggal DESC, shift DESC LIMIT ${batas}`) as Laporan[];
}

/** Semua laporan dalam rentang tanggal, urut dari yang paling lama. */
export async function laporanRentang(userId: number, dari: string, sampai: string) {
  const sql = await db();
  return (await sql`
    SELECT tanggal::text AS tanggal, shift, bagian, nama, tugas, kendala, link
    FROM reports
    WHERE user_id = ${userId} AND reports.tanggal BETWEEN ${dari}::date AND ${sampai}::date
    ORDER BY reports.tanggal, shift`) as Laporan[];
}

export async function ambilLaporan(userId: number, tanggal: string, shift: Shift) {
  const sql = await db();
  const rows = await sql`
    SELECT tanggal::text AS tanggal, shift, bagian, nama, tugas, kendala, link
    FROM reports WHERE user_id = ${userId} AND tanggal = ${tanggal}::date AND shift = ${shift}`;
  return (rows[0] as Laporan | undefined) ?? null;
}

/** Laporan terakhir sebelum tanggal dan shift ini. 'pagi' < 'sore' juga berlaku secara abjad. */
export async function laporanSebelumnya(userId: number, tanggal: string, shift: Shift) {
  const sql = await db();
  const rows = await sql`
    SELECT tanggal::text AS tanggal, shift, bagian, nama, tugas, kendala, link
    FROM reports
    WHERE user_id = ${userId} AND (reports.tanggal, shift) < (${tanggal}::date, ${shift}::text)
    ORDER BY reports.tanggal DESC, shift DESC LIMIT 1`;
  return (rows[0] as Laporan | undefined) ?? null;
}

export async function simpanLaporan(userId: number, l: Laporan) {
  const sql = await db();
  await sql`
    INSERT INTO reports (user_id, tanggal, shift, bagian, nama, tugas, kendala, link)
    VALUES (${userId}, ${l.tanggal}::date, ${l.shift}, ${l.bagian}, ${l.nama},
            ${JSON.stringify(l.tugas)}::jsonb, ${l.kendala}, ${l.link})
    ON CONFLICT (user_id, tanggal, shift) DO UPDATE SET
      bagian = EXCLUDED.bagian, nama = EXCLUDED.nama, tugas = EXCLUDED.tugas,
      kendala = EXCLUDED.kendala, link = EXCLUDED.link, diubah = now()`;
}

export async function hapusLaporan(userId: number, tanggal: string, shift: Shift) {
  const sql = await db();
  await sql`DELETE FROM reports
    WHERE user_id = ${userId} AND tanggal = ${tanggal}::date AND shift = ${shift}`;
}
