"use server";

import { redirect } from "next/navigation";
import {
  akhiriSesi, buatKode, hashKode, hashPassword, mulaiSesi, periksaLogin, userAktif,
} from "@/lib/auth";
import { db } from "@/lib/db";
import { bersihkanLaporan, isShift, isTanggal } from "@/lib/report";
import { hapusLaporan, simpanLaporan } from "@/lib/reports-db";

export type AuthState = { error: string; username: string; nama: string; bagian: string } | null;

const SANDI_TIDAK_SAH = "Kata sandi harus 8-200 karakter.";
const sandiSah = (p: string) => p.length >= 8 && p.length <= 200;

function bacaForm(form: FormData) {
  const ambil = (k: string) => String(form.get(k) ?? "").trim();
  return {
    isi: {
      username: ambil("username").toLowerCase(),
      nama: ambil("nama").slice(0, 60),
      bagian: ambil("bagian").slice(0, 60),
    },
    password: String(form.get("password") ?? ""),
  };
}

export async function daftar(_: AuthState, form: FormData): Promise<AuthState> {
  const { isi, password } = bacaForm(form);
  const gagal = (error: string) => ({ ...isi, error });
  if (!/^[a-z0-9._-]{3,30}$/.test(isi.username))
    return gagal("Username harus 3-30 karakter: huruf, angka, titik, garis bawah, atau strip.");
  if (!isi.nama || !isi.bagian) return gagal("Isi nama dan bagian.");
  if (!sandiSah(password)) return gagal(SANDI_TIDAK_SAH);

  const sql = await db();
  const rows = await sql`
    INSERT INTO users (username, password_hash, nama, bagian)
    VALUES (${isi.username}, ${await hashPassword(password)}, ${isi.nama}, ${isi.bagian})
    ON CONFLICT (username) DO NOTHING RETURNING id`;
  if (!rows[0]) return gagal("Username sudah dipakai. Pilih username lain.");
  await mulaiSesi(rows[0].id);
  redirect("/dashboard");
}

export async function masuk(_: AuthState, form: FormData): Promise<AuthState> {
  const { isi, password } = bacaForm(form);
  const hasil = await periksaLogin(isi.username, password);
  if ("error" in hasil) return { ...isi, error: hasil.error };
  await mulaiSesi(hasil.id);
  redirect("/dashboard");
}

/** Reset kata sandi dengan kode pemulihan. Kode hangus dan semua sesi lama diakhiri. */
export async function resetSandi(_: AuthState, form: FormData): Promise<AuthState> {
  const { isi, password } = bacaForm(form);
  if (!sandiSah(password)) return { ...isi, error: SANDI_TIDAK_SAH };
  const kode = String(form.get("kode") ?? "").slice(0, 100);
  const sql = await db();
  const [user] = await sql`
    UPDATE users SET password_hash = ${await hashPassword(password)}, kode_hash = NULL,
      gagal_login = 0, terkunci_sampai = NULL
    WHERE username = ${isi.username} AND kode_hash = ${hashKode(kode)} RETURNING id`;
  if (!user) return { ...isi, error: "Username atau kode pemulihan salah." };
  await sql`DELETE FROM sessions WHERE user_id = ${user.id}`;
  await mulaiSesi(user.id);
  redirect("/akun");
}

export async function keluar() {
  await akhiriSesi();
  redirect("/masuk");
}

type Gagal = { ok: false; error: string };
type Hasil = { ok: true } | Gagal;
const SESI_HABIS: Gagal = {
  ok: false,
  error: "Sesi berakhir. Masuk lagi di tab baru, lalu simpan ulang.",
};

export async function simpan(input: unknown): Promise<Hasil> {
  const user = await userAktif();
  if (!user) return SESI_HABIS;
  const laporan = bersihkanLaporan(input);
  if (!laporan) return { ok: false, error: "Tanggal atau shift tidak sah." };
  await simpanLaporan(user.id, laporan);
  return { ok: true };
}

export async function hapus(tanggal: unknown, shift: unknown): Promise<Hasil> {
  const user = await userAktif();
  if (!user) return SESI_HABIS;
  if (!isTanggal(tanggal) || !isShift(shift))
    return { ok: false, error: "Tanggal atau shift tidak sah." };
  await hapusLaporan(user.id, tanggal, shift);
  return { ok: true };
}

/** Nama dan bagian di profil mengisi setiap laporan baru. Laporan lama tidak berubah. */
export async function simpanProfil(nama: unknown, bagian: unknown): Promise<Hasil> {
  const user = await userAktif();
  if (!user) return SESI_HABIS;
  const [n, b] = [nama, bagian].map((v) => String(v ?? "").trim().replace(/\s+/g, " ").slice(0, 60));
  if (!n || !b) return { ok: false, error: "Isi nama dan bagian." };
  const sql = await db();
  await sql`UPDATE users SET nama = ${n}, bagian = ${b} WHERE id = ${user.id}`;
  return { ok: true };
}

const SANDI_SALAH = "Kata sandi saat ini salah.";

async function konfirmasiSandi(sandi: unknown) {
  const user = await userAktif();
  if (!user) return SESI_HABIS;
  const hasil = await periksaLogin(user.username, String(sandi ?? ""));
  if ("error" in hasil) {
    const error = hasil.error.startsWith("Username") ? SANDI_SALAH : hasil.error;
    return { ok: false as const, error };
  }
  return { ok: true as const, user };
}

/** Mengganti kata sandi dan mengeluarkan semua perangkat lain. */
export async function gantiSandi(lama: unknown, baru: unknown): Promise<Hasil> {
  if (typeof baru !== "string" || !sandiSah(baru)) return { ok: false, error: SANDI_TIDAK_SAH };
  const cek = await konfirmasiSandi(lama);
  if (!cek.ok) return cek;
  const sql = await db();
  await sql.transaction([
    sql`UPDATE users SET password_hash = ${await hashPassword(baru)} WHERE id = ${cek.user.id}`,
    sql`DELETE FROM sessions WHERE user_id = ${cek.user.id}`,
  ]);
  await mulaiSesi(cek.user.id);
  return { ok: true };
}

/** Membuat kode pemulihan baru. Kode lama langsung tidak berlaku. */
export async function buatKodePemulihan(
  sandi: unknown,
): Promise<{ ok: true; kode: string } | Gagal> {
  const cek = await konfirmasiSandi(sandi);
  if (!cek.ok) return cek;
  const kode = buatKode();
  const sql = await db();
  await sql`UPDATE users SET kode_hash = ${hashKode(kode)} WHERE id = ${cek.user.id}`;
  return { ok: true, kode };
}
