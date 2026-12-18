<img src="app/icon.svg" alt="" width="56">

# Generator Laporan Progres

Aplikasi web untuk menyusun laporan progres harian, pagi dan sore, dalam format teks yang siap ditempel ke grup chat. Tugas yang belum selesai terbawa ke laporan berikutnya, jadi tidak perlu diketik ulang.

| Laporan | Dashboard (mode gelap) |
| --- | --- |
| ![Halaman laporan pagi dengan daftar tugas dan pratinjau teks](docs/laporan.png) | ![Dashboard dengan grafik tugas selesai per hari](docs/dashboard.png) |

## Daftar isi

- [Fitur](#fitur)
- [Format laporan](#format-laporan)
- [Teknologi](#teknologi)
- [Menjalankan di komputer](#menjalankan-di-komputer)
- [Deploy ke Vercel](#deploy-ke-vercel)
- [Cara kerja isi otomatis](#cara-kerja-isi-otomatis)
- [Kanban](#kanban)
- [Akun dan keamanan](#akun-dan-keamanan)
- [Struktur project](#struktur-project)
- [Pemecahan masalah](#pemecahan-masalah)

## Fitur

- **Laporan pagi dan sore** dengan pratinjau langsung. Satu tombol menyalin teks sekaligus menyimpannya.
- **Tugas terbawa otomatis** dari pagi ke sore, dan dari sore ke pagi berikutnya.
- **Kanban** dengan kolom Belum mulai, Dikerjakan, dan Selesai. Geser kartu antarkolom atau atur slider progresnya, dan pratinjau langsung ikut berubah.
- **Dashboard** sebagai halaman pertama setelah masuk. Menampilkan 7, 30, atau 90 hari terakhir: status hari ini, tugas selesai per hari, tugas yang belum selesai, dan rincian per kategori.
- **Akun mandiri.** Tiap orang mendaftar sendiri dan hanya melihat laporannya sendiri.
- **Profil** berisi nama dan bagian yang mengisi setiap laporan baru.
- **Reset kata sandi** dengan kode pemulihan, tanpa layanan email.
- **Mode terang dan gelap**, serta tampilan yang menyesuaikan layar HP.

## Format laporan

Laporan pagi berisi target, sedangkan laporan sore berisi hasil.

<table>
<tr><th>Pagi</th><th>Sore</th></tr>
<tr valign="top"><td>

```text
PAGI
Bagian	: DEV/OPR
Nama	: Triee
Tanggal	: 17-12-2026

Tugas	:
* [NIS][Convert] KANu #2 [50-100%]

Kendala
-

Link Pendukung
```

</td><td>

```text
SORE
Bagian	: DEV/OPR
Nama	: Triee
Tanggal	: 17-12-2026

Tugas	:
* [NIS][Convert] KANu #2 [100%]
* [NIS][Convert] ANJ #1 [0-25%]

Kendala
-
Link Pendukung
NIS KANu 192.168.113.224
```

</td></tr>
</table>

Susunan satu baris tugas:

```text
* [Kategori][Subkategori] Deskripsi #hari-ke [progres]
```

Format ini dibuat oleh `formatLaporan` di `lib/report.ts` dan dijaga oleh tes di `test/report.test.ts`.

## Teknologi

| Bagian | Dipakai |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Actions), React 19, TypeScript |
| Antarmuka | Ant Design 6 |
| Database | Neon Postgres lewat `@neondatabase/serverless` |
| Hosting | Vercel |

## Menjalankan di komputer

Kebutuhan:

- Node.js 20.9 atau lebih baru. Untuk `npm test`, pakai Node.js 22.18 atau lebih baru.
- Database Neon. Paket Free sudah cukup.

```bash
npm install
cp .env.example .env.local
```

Isi `DATABASE_URL` di `.env.local`, lalu jalankan:

```bash
npm run dev
```

Buka <http://localhost:3000> dan buat akun pertama. Tabel database dibuat otomatis.

### Variabel lingkungan

| Nama | Wajib | Keterangan |
| --- | --- | --- |
| `DATABASE_URL` | Ya | Connection string Neon, dari **Connect** di dashboard Neon |

### Perintah

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Server pengembangan |
| `npm run build` | Build produksi |
| `npm start` | Menjalankan hasil build |
| `npm test` | Tes format laporan, isi otomatis, dan hitungan dashboard |
| `npm run typecheck` | Pemeriksaan tipe TypeScript |

## Deploy ke Vercel

Ringkasnya:

1. Push repo ini ke GitHub, lalu impor di <https://vercel.com/new>.
2. Pasang **Neon** dari Vercel Marketplace dengan region Singapura, lalu sambungkan ke project. `DATABASE_URL` terisi otomatis.
3. Atur **Settings > Functions > Function Regions** ke Singapura (`sin1`).
4. Deploy ulang, lalu buka aplikasinya dan buat akun.

Langkah rinci, domain sendiri, rollback, dan pemecahan masalah ada di [Panduan deploy ke Vercel](docs/deploy-vercel.md).

Versi baru cukup di-deploy ulang. Tabel dan kolom yang belum ada ditambahkan saat aplikasi pertama kali mengakses database, dan data lama tidak diubah.

## Cara kerja isi otomatis

| Laporan baru | Sumber tugas | Yang berubah |
| --- | --- | --- |
| Sore | Laporan pagi di hari yang sama | Tidak ada. Kendala dan link ikut disalin |
| Pagi | Laporan terakhir sebelumnya, hanya tugas yang belum 100% | Nomor `#` bertambah satu, progres mulai dari capaian terakhir dengan target 100% |

- Kalau laporan sore terlewat, laporan berikutnya memakai progres **awal** dari laporan pagi, karena angka akhirnya baru target.
- Di laporan sore, tugas yang selesai ditulis `[100%]`. Selain itu ditulis sebagai rentang, misalnya `[0-25%]`.
- Nama dan bagian berasal dari profil, tetapi masih bisa diubah untuk satu laporan saja.
- Tanggal dan shift awal mengikuti WIB. Sebelum pukul 12.00 yang terbuka adalah laporan pagi.

Dashboard mengenali tugas dari kategori, subkategori, dan deskripsinya. Tugas yang namanya diganti dihitung sebagai tugas baru.

## Kanban

Buka dari menu **Kanban** atau tombol **Daftar / Kanban** di kartu Tugas. Kanban hanya tampilan lain dari laporan yang sama, jadi isinya tetap disimpan lewat tombol **Simpan**.

| Kartu dipindah ke | Progres menjadi |
| --- | --- |
| Belum mulai | `0%` |
| Dikerjakan | `25%` dari Belum mulai, atau `75%` dari Selesai. Progres awal tidak melebihi angka ini |
| Selesai | `100%`, progres awal tetap |

- Di laporan pagi, kolom menunjukkan target hari ini. Di laporan sore, kolom menunjukkan capaian.
- Seret kartu dengan mouse, atau pakai slider dan tombol **Selesai** di kartu. Slider juga bisa dipakai dengan keyboard dan di layar sentuh.
- Tombol **Ubah** membuka isian kategori, subkategori, deskripsi, nomor hari, rentang progres, dan hapus tugas.

## Akun dan keamanan

- Kata sandi disimpan sebagai hash scrypt dengan salt. Token sesi dan kode pemulihan hanya disimpan sebagai hash SHA-256.
- Sesi berlaku 30 hari dan disimpan di cookie `HttpOnly`.
- Login terkunci 15 menit setelah 8 kali salah kata sandi.
- Mengganti atau mereset kata sandi mengakhiri sesi di semua perangkat lain.

> [!IMPORTANT]
> Pendaftaran terbuka untuk siapa pun yang tahu alamat aplikasinya.

### Lupa kata sandi

1. Selagi masih bisa masuk, buka **Profil dan akun** dari menu user, buat **kode pemulihan**, lalu simpan di tempat aman. Kode hanya ditampilkan sekali.
2. Saat lupa, klik **Lupa kata sandi?** di halaman masuk dan isi kode tersebut.
3. Buat kode baru setelahnya, karena satu kode hanya berlaku sekali.

Kalau kodenya juga hilang, pemilik database bisa memasang kode sementara lewat SQL Editor Neon. Ganti `KODEACAK` dengan 20 karakter acak berupa angka dan huruf besar, tanpa strip dan tanpa huruf I, L, atau O. Ganti juga `nama-user` dengan username dalam huruf kecil.

```sql
UPDATE users
SET kode_hash = encode(sha256('KODEACAK'::bytea), 'hex')
WHERE username = 'nama-user';
```

## Struktur project

```text
app/
  page.tsx, editor.tsx    Halaman laporan
  kanban.tsx              Tampilan Kanban untuk tugas laporan
  dashboard/              Dashboard dan grafik
  akun/                   Profil, kode pemulihan, ganti kata sandi
  masuk/ daftar/ reset/   Halaman masuk, daftar, dan reset
  actions.ts              Server Actions
  kepala.tsx              Header dan menu
  ilustrasi.tsx           Logo dan gambar SVG
  lobeTheme.ts            Tema Ant Design, terang dan gelap
  globals.css             Tata letak dan warna ilustrasi
lib/
  report.ts               Format teks, isi otomatis, pembersihan input
  dashboard.ts            Perhitungan dashboard
  auth.ts                 Kata sandi, sesi, kode pemulihan
  db.ts, reports-db.ts    Koneksi, skema, dan query database
  waktu.ts                Tanggal dan shift menurut WIB
test/                     Tes unit
```

## Pemecahan masalah

| Gejala | Penyebab dan solusi |
| --- | --- |
| "Database belum tersambung" | `DATABASE_URL` belum diisi. Isi, lalu deploy ulang atau jalankan ulang server |
| "Halaman gagal dimuat" | Database tidak merespons atau connection string salah. Periksa `DATABASE_URL` dan status project di Neon |
| Teks tidak tersalin | Browser hanya mengizinkan salin otomatis lewat HTTPS atau `localhost`. Blok teks di pratinjau, lalu salin manual |
| Halaman sempat tampil tanpa gaya | Versi `@ant-design/cssinjs` berbeda dari yang dipakai `antd`. Samakan keduanya, lalu periksa dengan `npm ls @ant-design/cssinjs` |
