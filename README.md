# Generator laporan progres

Aplikasi Next.js untuk menyusun laporan progres pagi dan sore, lalu menyalin teksnya. Data disimpan di Neon Postgres. Tiap orang membuat akun sendiri dan hanya melihat laporannya sendiri.

## Deploy ke Vercel

1. Push folder ini ke GitHub, lalu impor repo-nya di Vercel.
2. Di project Vercel, buka **Storage**, tambahkan **Neon** (paket Free), dan sambungkan ke project. `DATABASE_URL` terisi otomatis.
   Kalau database Neon dibuat terpisah, isi `DATABASE_URL` sendiri di **Settings > Environment Variables**.
3. Deploy ulang. Tabel dibuat otomatis saat aplikasi pertama kali dipakai.

## Jalankan di komputer

```
npm install
copy .env.example .env.local   # lalu isi DATABASE_URL
npm run dev
```

`npm test` memeriksa format keluaran terhadap contoh laporan.

## Aturan isi otomatis

- **Nama** dan **bagian** diambil dari profil (klik username di kanan atas). Keduanya masih bisa diubah untuk satu laporan saja.
- Laporan **sore** baru mengambil tugas dari laporan pagi di hari yang sama.
- Laporan **pagi** baru mengambil tugas yang belum 100% dari laporan terakhir, dengan nomor hari (`#`) bertambah satu.
- Di laporan sore, tugas yang selesai ditulis `[100%]`. Selain itu ditulis sebagai rentang, misalnya `[0-25%]`.
- Tanggal dan shift awal mengikuti WIB. Sebelum jam 12 siang terbuka laporan pagi.

## Tampilan

Tombol lampu di kanan atas mengganti mode terang dan gelap. Kunjungan pertama mengikuti pengaturan perangkat. Warna komponen ada di `app/lobeTheme.ts`, sedangkan warna ilustrasi dan tata letak ada di `app/globals.css`.

## Dashboard

Menampilkan status laporan hari ini, tugas selesai per hari, tugas yang belum selesai, dan rincian per kategori untuk 7, 30, atau 90 hari terakhir. Tugas dikenali dari kategori, subkategori, dan deskripsinya, jadi mengganti nama tugas di tengah jalan membuatnya dihitung sebagai tugas baru.

## Lupa kata sandi

Tiap orang membuat **kode pemulihan** di menu akun (klik username di kanan atas), lalu memakainya di halaman **Lupa kata sandi?**. Kode hanya berlaku sekali, jadi buat kode baru setelah reset.

Kalau kodenya juga hilang, pemilik database bisa memasang kode sementara lewat SQL Editor Neon. Ganti `KODEACAK` dengan 20 karakter acak: angka dan huruf besar, tanpa strip dan tanpa huruf I, L, O.

```sql
UPDATE users SET kode_hash = encode(sha256('KODEACAK'::bytea), 'hex') WHERE username = 'nama-user';
```
