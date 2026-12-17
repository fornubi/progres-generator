# Panduan deploy ke Vercel

Panduan ini membawa aplikasi dari folder di komputer sampai bisa dibuka lewat internet, dengan database Neon. Nama menu dicek dari dokumentasi Vercel dan Neon pada 17 Desember 2026 dan bisa berubah.

- [Sebelum mulai](#sebelum-mulai)
- [1. Push kode ke GitHub](#1-push-kode-ke-github)
- [2. Impor project ke Vercel](#2-impor-project-ke-vercel)
- [3. Buat dan sambungkan database Neon](#3-buat-dan-sambungkan-database-neon)
- [4. Samakan region](#4-samakan-region)
- [5. Deploy ulang](#5-deploy-ulang)
- [6. Periksa hasilnya](#6-periksa-hasilnya)
- [Setelah online](#setelah-online)
- [Pemecahan masalah](#pemecahan-masalah)

## Sebelum mulai

Yang dibutuhkan:

- Akun GitHub yang memiliki repo ini.
- Akun Vercel. Paling mudah mendaftar dengan akun GitHub yang sama.
- Akun Neon tidak wajib, karena bisa dibuat dari Vercel di langkah 3.

> [!IMPORTANT]
> Paket **Hobby** (gratis) di Vercel hanya untuk pemakaian pribadi dan non-komersial. Kalau aplikasi ini dipakai untuk pekerjaan perusahaan, baca [Fair Use Guidelines](https://vercel.com/docs/limits/fair-use-guidelines) dan [Terms of Service](https://vercel.com/legal/terms) dulu. Pemakaian komersial memerlukan paket Pro.

## 1. Push kode ke GitHub

Pastikan build berhasil di komputer:

```bash
npm install
npm test
npm run build
```

Lalu kirim perubahan terakhir:

```bash
git add .
git status
git commit -m "Siap deploy"
git push origin main
```

Di hasil `git status`, pastikan **tidak ada** `.env.local`. File itu berisi kata sandi database dan sudah dikecualikan lewat `.gitignore`.

Untuk repo privat di paket Hobby, pembuat commit harus pemilik akun Vercel-nya. Periksa dengan `git config user.email`: alamatnya harus terdaftar di akun GitHub Anda.

## 2. Impor project ke Vercel

1. Buka <https://vercel.com/new> dan masuk.
2. Pilih akun GitHub Anda, cari repo ini, lalu klik **Import**.
   Kalau repo tidak muncul, klik **Adjust GitHub App Permissions** dan beri Vercel akses ke repo tersebut.
3. Biarkan semua pengaturan build seperti bawaannya. Vercel mengenali Next.js secara otomatis.
4. Klik **Deploy** dan tunggu selesai.

Saat dibuka, aplikasi menampilkan **"Database belum tersambung"**. Itu wajar, karena database baru dibuat di langkah berikutnya.

## 3. Buat dan sambungkan database Neon

Pilih salah satu cara.

### Cara A: lewat Vercel (disarankan)

1. Buka [Neon di Vercel Marketplace](https://vercel.com/marketplace/neon) dan klik **Install**.
2. Pilih **Create New Neon Account**, klik **Continue**, lalu pilih team Vercel Anda.
3. Di **Configuration and Plan**:
   - **Region:** Singapore, yang paling dekat dari Indonesia. Region tidak bisa diubah setelah database dibuat.
   - **Auth:** matikan. Aplikasi ini punya sistem akun sendiri.
   - **Realtime:** biarkan mati.
   - **Installation Plan:** Free.
4. Klik **Continue**, periksa ringkasannya, lalu klik **Create**.
5. Di **Connect a Project**, pilih project aplikasi ini.
   - **Environments:** biarkan **Production** dan **Preview** terpilih.
   - **Create database branch for deployment:** centang **Preview** supaya deployment percobaan memakai salinan database, bukan data asli.
   - **Custom Prefix:** kosongkan. Aplikasi mencari nama `DATABASE_URL` persis.
6. Klik **Connect**.

Kalau langkah 5 terlewat, buka **Storage**, pilih database-nya, lalu **Connect to Project**.

### Cara B: database Neon yang sudah ada

1. Di [Neon Console](https://console.neon.tech), buka project Anda, klik **Connect**, lalu salin connection string-nya.
2. Di Vercel, buka project lalu **Settings > Environment Variables**.
3. Tambahkan variabel `DATABASE_URL` berisi connection string tadi untuk **Production**, lalu simpan.

Untuk **Preview**, sebaiknya pakai connection string dari branch Neon lain. Kalau memakai nilai yang sama, deployment percobaan menulis ke data asli.

## 4. Samakan region

Secara bawaan, kode berjalan di Washington, D.C. (`iad1`). Kalau database ada di Singapura, setiap query harus bolak-balik ke Amerika dan halaman terasa lambat.

1. Di project Vercel, buka **Settings > Functions**.
2. Di **Function Regions**, pilih **Singapore (`sin1`)**, lalu simpan.

Kalau database Anda ada di region lain, pilih region Vercel yang paling dekat dengan database itu. Region Neon terlihat di connection string, misalnya `ap-southeast-1` untuk Singapura.

## 5. Deploy ulang

Variabel dan region baru hanya berlaku untuk deployment baru.

1. Buka tab **Deployments**.
2. Di deployment paling atas, klik menu titik tiga, lalu **Redeploy**.

Tidak perlu menjalankan migrasi. Tabel dibuat otomatis saat aplikasi pertama kali mengakses database.

## 6. Periksa hasilnya

Buka alamat `https://nama-project.vercel.app`, lalu:

- [ ] Halaman **Masuk** tampil tanpa pesan "Database belum tersambung".
- [ ] **Buat akun** berhasil dan halaman laporan terbuka.
- [ ] **Salin dan simpan** berhasil, dan laporannya muncul di **Riwayat**.
- [ ] Laporan masih ada setelah halaman dimuat ulang.
- [ ] **Dashboard** menampilkan laporan tadi.
- [ ] **Kode pemulihan** dibuat di **Profil dan akun**, lalu disimpan di tempat aman.

## Setelah online

### Memperbarui aplikasi

Setiap push ke branch `main` langsung menjadi versi online. Push ke branch lain menghasilkan alamat percobaan sendiri:

```bash
git checkout -b coba-fitur
git push -u origin coba-fitur
```

### Kembali ke versi sebelumnya

Di halaman utama project, klik **Instant Rollback** pada bagian Production Deployment. Paket Hobby hanya bisa kembali ke satu versi sebelumnya. Isi database tidak ikut kembali.

Setelah rollback, push baru tidak otomatis online. Klik **Manage** di tempat yang sama dan pilih deployment terbaru untuk mengembalikannya.

### Memakai domain sendiri

1. Buka **Settings > Domains**, klik **Add Existing**, lalu masukkan domainnya.
2. Tambahkan record DNS yang ditampilkan Vercel di penyedia domain Anda: **CNAME** untuk subdomain seperti `laporan.contoh.com`, atau **A** untuk domain utama.
3. Tunggu sampai statusnya valid. HTTPS diurus oleh Vercel.

### Membatasi akses

Halaman daftar terbuka untuk siapa pun yang tahu alamatnya. Vercel bisa menutup seluruh aplikasi lewat **Settings > Deployment Protection**:

| Pilihan | Paket | Cocok untuk |
| --- | --- | --- |
| Vercel Authentication, **All Deployments** | Semua | Pemakaian sendiri, karena pengunjung harus masuk dengan akun Vercel yang punya akses |
| Password Protection | Pro, $20 per bulan per project | Tim dengan satu kata sandi bersama |

### Batas paket Free Neon

Paket Free memberi 1 GB penyimpanan dan 100 CU-jam per project setiap bulan. Database berhenti setelah 5 menit tanpa aktivitas, jadi halaman pertama setelah itu sedikit lebih lambat.

## Pemecahan masalah

| Gejala | Solusi |
| --- | --- |
| Repo tidak muncul saat impor | Klik **Adjust GitHub App Permissions** dan beri akses ke repo |
| Deployment ditolak karena pembuat commit | Samakan `git config user.email` dengan email di GitHub, hubungkan GitHub di **Account Settings > Login Connections**, lalu buat commit baru |
| Build gagal | Jalankan `npm run build` di komputer dan perbaiki errornya. Lognya ada di tab **Deployments** |
| "Database belum tersambung" | Pastikan `DATABASE_URL` ada untuk environment **Production** tanpa prefix, lalu deploy ulang |
| "Halaman gagal dimuat" | Buka log project di Vercel untuk melihat error aslinya. Biasanya connection string salah atau kuota Neon habis |
| Alamat percobaan meminta login Vercel | Itu Deployment Protection bawaan. Bagikan alamat production, bukan alamat percobaan |
| Setiap halaman terasa lambat | Periksa apakah region Vercel dan Neon sudah sama, lihat [langkah 4](#4-samakan-region) |
| Push baru tidak muncul di alamat production | Project mungkin dalam keadaan rollback. Klik **Manage** di Production Deployment |
