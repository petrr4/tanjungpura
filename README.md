# Tanjung Pura Heritage Eco-Trail

Website peta dan tur digital kawasan bersejarah Tanjung Pura, dibangun menggunakan React, Vite, Leaflet, dan Supabase.

## Menjalankan proyek

Gunakan Node.js 20 atau lebih baru. Supabase JS dipatok pada versi `2.109.0`, versi terakhir yang masih mendukung Node.js 20. Versi ini dipilih agar kompatibel dengan instalasi Node.js 20 yang mungkin sudah digunakan di komputer pengembang. Untuk versi Supabase JS yang lebih baru, tingkatkan Node.js ke versi 22 atau lebih baru.

```bash
npm install
```

Salin `.env.example` menjadi `.env.local`, lalu isi URL project dan Publishable Key dari Supabase Dashboard.

```env
VITE_SUPABASE_URL=https://PROJECT_ID.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Jalankan aplikasi:

```bash
npm run dev
```

Build produksi:

```bash
npm run build
```

## Konfigurasi Supabase (wajib untuk login dan masukan)

1. Buat project di [Supabase Dashboard](https://supabase.com/dashboard).
2. Pada **Authentication → Sign In / Providers**, aktifkan **Anonymous Sign-Ins**.
3. Buka **SQL Editor**, jalankan seluruh isi `supabase/schema.sql`.
4. Buka **Project Settings / Connect**, salin Project URL dan Publishable Key ke `.env.local`.
5. Matikan dan jalankan ulang Vite setelah file environment dibuat atau diubah.

Aplikasi menggunakan Supabase Anonymous Sign-In. Pengunjung hanya mengisi nama dan email; tidak ada password, OTP, atau verifikasi email. Nama dan email disimpan dalam tabel `profiles`, sedangkan sesi autentikasi anonim disimpan oleh Supabase pada browser.

**Batasan identitas anonim:** sesi hanya dapat dikenali pada browser/perangkat yang sama. Jika pengunjung keluar, membersihkan data browser, atau berganti perangkat, ID anonim lama tidak dapat dipulihkan hanya dengan memasukkan email yang sama. Email yang diisi merupakan data profil, bukan email terverifikasi.

## Masukan tur

Setiap titik tur memiliki formulir penilaian dan komentar. Pengunjung harus masuk terlebih dahulu untuk mengirim masukan. Data disimpan di tabel `tour_feedback`, disertai `user_id`, `stop_id`, nama lokasi, penilaian, komentar, dan waktu pengiriman.

Setiap pengguna hanya dapat mengirim satu masukan per titik. Riwayat pengiriman dibaca kembali dari Supabase ketika sesi pengunjung dipulihkan. Kebijakan Row Level Security (RLS) membatasi pengunjung agar hanya dapat membaca profil dan masukan miliknya sendiri. Admin dapat memeriksa seluruh data melalui Supabase Dashboard/SQL Editor.

Contoh query admin untuk melihat masukan:

```sql
select
  f.created_at,
  p.full_name,
  p.email,
  f.stop_id,
  f.stop_name,
  f.rating,
  f.message
from public.tour_feedback f
left join public.profiles p on p.user_id = f.user_id
order by f.created_at desc;
```

Jangan meletakkan Secret Key atau Service Role Key di frontend. Gunakan hanya Publishable Key pada `.env.local`. Sebelum website dibuka untuk umum, aktifkan CAPTCHA/Turnstile pada alur anonymous sign-in untuk mengurangi penyalahgunaan pembuatan sesi anonim.

## Isi folder

- `src/App.jsx` – tampilan dan logika peta, tur, paspor, halaman Credit, login, dan masukan.
- `src/data.js` – data 15 titik, foto, linimasa, dan video.
- `src/credits.js` – data Credit, dosen, mitra, dan Developed by.
- `src/lib/supabase.js` – inisialisasi Supabase.
- `src/hooks/useAuth.js` – sesi anonim dan profil pengunjung.
- `supabase/schema.sql` – tabel, indeks, izin, dan kebijakan RLS.
- `.env.example` – contoh konfigurasi environment.

## Foto tempo dulu

Setiap lokasi pada `src/data.js` memiliki properti `archive` dengan `src`, `caption`, dan `source`. Masukkan foto ke `public/media/arsip/`, lalu isi path, keterangan foto, dan sumbernya pada data lokasi terkait.

## Credit

Data tim dapat diperbarui melalui `src/credits.js`. Data yang saat ini tersedia meliputi ketua, 12 anggota dengan identitas lengkap, satu slot placeholder untuk anggota ke-13, dosen pembimbing lapangan, dan Pemerintah Kabupaten Langkat sebagai mitra. Ganti placeholder anggota ke-13 ketika nama, NIM, dan program studinya sudah tersedia. Ubah placeholder `developer.name` jika nama pengembang ingin ditampilkan.

## Catatan deployment

Untuk deployment GitHub Pages, workflow sudah menyiapkan build Vite. Tambahkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` pada **Repository Settings → Secrets and variables → Actions → Variables**. Keduanya akan dibaca oleh workflow saat build. Jika memakai Netlify/Vercel, masukkan nama environment variable yang sama pada pengaturan project hosting. Publish directory Vite adalah `dist`.
