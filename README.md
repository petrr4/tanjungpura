# Tanjung Pura Heritage Eco-Trail (React + Vite)

Port dari web aslinya (data, teks, rute, perilaku sama) dengan tema baru biru malam + emas.
Tambahan: zoom peta, tombol lanjut, pencarian titik, bagikan progres, tata letak desktop.
Tanpa backend.

```
npm install
npm run dev       # http://localhost:5173
npm run build     # hasil di folder dist
```

Deploy Netlify: build command `npm run build`, publish directory `dist`.
Formulir masukan memakai Netlify Forms (form tersembunyi "masukan" ada di index.html),
jadi kiriman masukan baru muncul setelah situs di-deploy ke Netlify.

## Isi folder
- `src/data.js`   : 15 titik, linimasa, daftar drone (salinan data asli)
- `src/route.js`  : garis rute di atas peta dasar + posisi Eco-Node
- `src/App.jsx`   : seluruh tampilan dan logika (tab, tour, paspor, eco, dst.)
- `src/styles.css`: CSS asli
- `public/media/peta.jpg` dan `titik-*.jpg`: gambar yang tertanam di HTML asli

## WAJIB: salin file media dari proyek asli
Foto dan video drone tidak ikut tertanam di HTML, jadi tidak bisa saya ekstrak.
Salin dari folder `media/` proyek asli ke `public/media/` dengan nama yang sama:
- drone_0725.jpg
- drone_0732.jpg
- drone_0744.mp4
- drone_0744_poster.jpg
- drone_0745.mp4
- drone_0745_poster.jpg
- drone_0751.jpg
- drone_0754.mp4
- drone_0754_poster.jpg
- drone_0755.mp4
- drone_0755_poster.jpg
- drone_0761.jpg
- drone_klenteng.jpg
- drone_pengawal.jpg
- drone_ruko.jpg
- drone_smpn1.jpg
- roemah_adab.jpg
- rumah_amir_hamzah.jpg
- rumah_kp_pengawal.jpg
- rumah_ok_nurdin.jpg

Bila file belum ada, gambar/video itu otomatis disembunyikan (tidak merusak tampilan).
