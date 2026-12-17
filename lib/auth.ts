import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { db, dbTerpasang } from "./db";

const COOKIE = "sesi";
const UMUR_HARI = 30;
const scryptAsync = promisify(scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>;

export type User = {
  id: number;
  username: string;
  nama: string;
  bagian: string;
  punyaKode: boolean;
};

const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

// Tanpa I, L, O, dan U supaya tidak tertukar saat disalin dari kertas.
const HURUF_KODE = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** Kode pemulihan 100 bit, misalnya 7K2QD-M4XWA-09TRB-HE5NC. Yang disimpan hanya hash-nya. */
export function buatKode() {
  const huruf = Array.from(randomBytes(20), (b) => HURUF_KODE[b & 31]).join("");
  return huruf.match(/.{5}/g)!.join("-");
}

export const hashKode = (kode: string) =>
  hashToken(
    kode.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1"),
  );

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

async function cekPassword(password: string, simpanan: string) {
  const [salt, hash] = simpanan.split(":").map((h) => Buffer.from(h, "hex"));
  return timingSafeEqual(await scryptAsync(password, salt, 64), hash);
}

const MAKS_GAGAL = 8;

/** Memeriksa kata sandi. Akun terkunci 15 menit setelah 8 kali salah. */
export async function periksaLogin(
  username: string,
  password: string,
): Promise<{ id: number } | { error: string }> {
  const sql = await db();
  const [user] = await sql`
    SELECT id, password_hash, coalesce(terkunci_sampai > now(), false) AS terkunci
    FROM users WHERE username = ${username}`;
  if (user?.terkunci) return { error: "Terlalu banyak percobaan. Coba lagi dalam 15 menit." };
  if (!user || password.length > 200 || !(await cekPassword(password, user.password_hash))) {
    if (user)
      await sql`
        UPDATE users SET
          gagal_login = CASE WHEN gagal_login + 1 >= ${MAKS_GAGAL}::int THEN 0 ELSE gagal_login + 1 END,
          terkunci_sampai = CASE WHEN gagal_login + 1 >= ${MAKS_GAGAL}::int
            THEN now() + interval '15 minutes' ELSE terkunci_sampai END
        WHERE id = ${user.id}`;
    return { error: "Username atau kata sandi salah." };
  }
  await sql`UPDATE users SET gagal_login = 0, terkunci_sampai = NULL WHERE id = ${user.id}`;
  return { id: user.id };
}

export async function mulaiSesi(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const sql = await db();
  await sql.transaction([
    sql`DELETE FROM sessions WHERE berakhir < now()`,
    sql`INSERT INTO sessions (token_hash, user_id, berakhir)
        VALUES (${hashToken(token)}, ${userId}, now() + make_interval(days => ${UMUR_HARI}::int))`,
  ]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: UMUR_HARI * 86400,
  });
}

export async function akhiriSesi() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  jar.delete(COOKIE);
  if (token) {
    const sql = await db();
    await sql`DELETE FROM sessions WHERE token_hash = ${hashToken(token)}`;
  }
}

export async function userAktif(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !dbTerpasang()) return null;
  const sql = await db();
  const rows = await sql`
    SELECT u.id, u.username, u.nama, u.bagian, u.kode_hash IS NOT NULL AS "punyaKode"
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ${hashToken(token)} AND s.berakhir > now()`;
  return (rows[0] as User) ?? null;
}
