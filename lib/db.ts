import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

type Sql = NeonQueryFunction<false, false>;
let siap: Promise<Sql> | undefined;

export const dbTerpasang = () => Boolean(process.env.DATABASE_URL);

async function siapkan(): Promise<Sql> {
  const sql = neon(process.env.DATABASE_URL!);
  await sql.transaction([
    // Kunci ini mencegah dua instance membuat tabel bersamaan.
    sql`SELECT pg_advisory_xact_lock(727401)`,
    sql`CREATE TABLE IF NOT EXISTS users (
      id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      username text NOT NULL UNIQUE,
      password_hash text NOT NULL,
      nama text NOT NULL,
      bagian text NOT NULL,
      gagal_login integer NOT NULL DEFAULT 0,
      terkunci_sampai timestamptz,
      dibuat timestamptz NOT NULL DEFAULT now()
    )`,
    sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS kode_hash text`,
    sql`CREATE TABLE IF NOT EXISTS sessions (
      token_hash text PRIMARY KEY,
      user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      berakhir timestamptz NOT NULL
    )`,
    sql`CREATE TABLE IF NOT EXISTS reports (
      id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      tanggal date NOT NULL,
      shift text NOT NULL CHECK (shift IN ('pagi', 'sore')),
      bagian text NOT NULL,
      nama text NOT NULL,
      tugas jsonb NOT NULL,
      kendala text NOT NULL,
      link text NOT NULL,
      diubah timestamptz NOT NULL DEFAULT now(),
      UNIQUE (user_id, tanggal, shift)
    )`,
  ]);
  return sql;
}

/** Koneksi Neon. Tabel dibuat otomatis pada pemakaian pertama. */
export async function db(): Promise<Sql> {
  siap ??= siapkan().catch((e) => {
    siap = undefined;
    throw e;
  });
  return siap;
}
