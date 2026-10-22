# Jesi Laundry API

REST API untuk website company profile Jesi Laundry (UMKM laundry). Dibangun dengan Node 24, Express 5, TypeScript, Prisma 7 di atas Neon Postgres, dan dijalankan di Vercel.

Dokumen lain: spesifikasi lengkap di `docs/PROMPT_JESI_LAUNDRY_BACKEND.md`, keputusan dan catatan tiap fase di `docs/PLAN.md`, skema database di `docs/DATABASE.md`, GitHub Actions di `docs/CI_CD.md`, dan dokumentasi API di `docs/openapi.json`.

## Daftar isi

1. [Setup lokal](#1-setup-lokal)
2. [Branch Neon](#2-branch-neon)
3. [Variabel lingkungan](#3-variabel-lingkungan)
4. [Vercel](#4-vercel)
5. [Dokumentasi API (OpenAPI)](#5-dokumentasi-api-openapi)
6. [Mengisi data lewat API admin](#6-mengisi-data-lewat-api-admin)
7. [Retensi data pribadi](#7-retensi-data-pribadi)
8. [CI](#8-ci)
9. [Runbook](#9-runbook)
10. [Checklist go-live](#10-checklist-go-live)

## 1. Setup lokal

Prasyarat: Node 24 (versi ada di `.nvmrc`; pakai `nvm use` atau `fnm use`), npm, dan akses ke proyek Neon.

```bash
npm ci                      # memasang dependensi dan menjalankan `prisma generate`
cp .env.example .env        # lalu isi nilainya (bagian 3). JANGAN commit file .env
npm run db:migrate          # menerapkan migrasi ke branch Neon `dev`
npm run db:seed             # membuat akun OWNER pertama (dari SEED_ADMIN_EMAIL dan SEED_ADMIN_PASSWORD)
npm run db:seed:sample      # opsional, KHUSUS development: data contoh (profil, outlet, layanan, harga, FAQ)
npm run dev:node            # server lokal di http://localhost:3000 (tsx watch)
```

`npm run dev:vercel` menjalankan aplikasi lewat runtime Vercel (`vercel dev`), berguna untuk memeriksa perilaku yang bergantung pada Vercel.

Perintah yang sering dipakai:

| Perintah                                          | Fungsi                                                                                                                                                                                                                            |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm test`                                        | Seluruh tes, **termasuk tes integrasi** ke branch Neon `test` (butuh `TEST_DATABASE_URL`). Jalankan ini sebelum setiap push. Antara 6 dan 11 menit, tergantung kecepatan Neon saat itu (342 dan 635 detik pada dua run terakhir). |
| `npm run test:unit`                               | Hanya tes tanpa database (yang dijalankan CI), sekitar 10 detik                                                                                                                                                                   |
| `npm run lint` · `npm run typecheck`              | ESLint dan TypeScript                                                                                                                                                                                                             |
| `npm run docs:openapi`                            | Membuat ulang `docs/openapi.json` dari skema Zod. `npm run docs:openapi:check` memeriksa bahwa file itu mutakhir.                                                                                                                 |
| `npm run db:migrate`                              | Membuat dan menerapkan migrasi pada branch `dev`, lalu membuat ulang klien Prisma                                                                                                                                                 |
| `npm run db:deploy`                               | Menerapkan migrasi yang sudah ada (`prisma migrate deploy`). Untuk produksi dipakai lewat GitHub Actions (bagian 9).                                                                                                              |
| `npm run db:seed`                                 | Hanya membuat akun OWNER pertama. **Satu-satunya seed yang boleh dijalankan ke produksi.**                                                                                                                                        |
| `npm run db:seed:sample`                          | Data contoh dengan nomor dan harga placeholder. Ditolak bila `NODE_ENV=production`, dan selalu menampilkan database tujuan lalu meminta Anda mengetik `yes`.                                                                      |
| `npm run db:studio`                               | Prisma Studio                                                                                                                                                                                                                     |
| `npm run admin:reset-password -- --email <email>` | Memulihkan akun admin (bagian 9.6)                                                                                                                                                                                                |

Aturan penting: **tes integrasi menghapus seluruh isi database `TEST_DATABASE_URL`**. Jangan pernah mengarahkannya ke branch `dev` atau `main`. Jangan menjalankan dua `npm test` bersamaan: keduanya memakai branch `test` yang sama.

## 2. Branch Neon

Semua branch berada di satu proyek Neon (region `ap-southeast-1`, Singapura).

| Branch | Dipakai untuk                         | Catatan                                                                                     |
| ------ | ------------------------------------- | ------------------------------------------------------------------------------------------- |
| `main` | **Produksi**                          | Hanya diubah lewat migrasi dan API admin. Tidak pernah dipakai untuk pengembangan atau tes. |
| `dev`  | Pengembangan lokal dan Vercel Preview | Boleh berisi data contoh (`db:seed:sample`).                                                |
| `test` | Tes integrasi                         | **Isinya dihapus** sebelum tiap tes. Skema diterapkan otomatis oleh `npm test`.             |

Setiap branch punya connection string sendiri. Ada dua bentuk:

- **Pooled** (host mengandung `-pooler`): dipakai aplikasi (`DATABASE_URL`).
- **Direct** (tanpa `-pooler`): dipakai Prisma CLI untuk migrasi (`DATABASE_URL_UNPOOLED`).

## 3. Variabel lingkungan

Lokal: file `.env` (daftar lengkap dengan komentar ada di `.env.example`). Produksi: pengaturan environment Vercel. **Jangan menaruh nilai asli di repositori.** `src/config/env.ts` memeriksa semuanya saat aplikasi mulai dan gagal dengan pesan yang menyebut setiap kunci yang salah.

Kolom "Wajib di produksi": **Ya** berarti aplikasi menolak start bila `NODE_ENV=production` dan kunci itu kosong. Kolom "Contoh bentuk" hanya menunjukkan bentuk, bukan nilai.

| Nama                            | Wajib di produksi                    | Sumber                                                     | Contoh bentuk                                                                                                                                                                                         |
| ------------------------------- | ------------------------------------ | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                      | Diisi Vercel otomatis (`production`) | Vercel                                                     | `development`, `test`, `production`                                                                                                                                                                   |
| `LOG_LEVEL`                     | Tidak (default `info`)               | Anda                                                       | `info`                                                                                                                                                                                                |
| `CORS_ORIGINS`                  | **Ya**                               | Domain frontend                                            | `https://<frontend>.vercel.app` (origin persis, tanpa path dan tanpa `/` di akhir; pisahkan dengan koma). **Di produksi harus `https` dan bukan localhost atau `127.0.0.1`**: aplikasi menolak start. |
| `PORT`                          | Tidak                                | Anda                                                       | `3000` (hanya untuk `npm run dev:node`; Vercel mengabaikannya)                                                                                                                                        |
| `CLIENT_IP_HEADER`              | **Ya, tanpa nilai bawaan**           | Hasil pengukuran di deployment Preview (checklist go-live) | `x-real-ip`, `x-forwarded-for`, `x-vercel-forwarded-for`, atau `socket`; `auto` hanya untuk development dan tes dan ditolak di produksi                                                               |
| `DATABASE_URL`                  | **Ya**                               | Neon, branch yang sesuai, **pooled**                       | `postgresql://role:***@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&connect_timeout=15`                                                                                         |
| `DATABASE_URL_UNPOOLED`         | Tidak di Vercel (hanya Prisma CLI)   | Neon, branch yang sesuai, **direct**                       | `postgresql://role:***@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`                                                                                                                   |
| `TEST_DATABASE_URL`             | Tidak (hanya laptop)                 | Neon, branch `test`                                        | seperti `DATABASE_URL`, untuk branch `test`                                                                                                                                                           |
| `SEED_ADMIN_EMAIL`              | Tidak (hanya saat seed)              | Anda                                                       | `owner@domain.id`                                                                                                                                                                                     |
| `SEED_ADMIN_PASSWORD`           | Tidak (hanya saat seed)              | Anda                                                       | 12 sampai 128 karakter; isi keduanya atau tidak sama sekali                                                                                                                                           |
| `IP_HASH_SALT`                  | **Ya** (di semua environment)        | `openssl rand -hex 32`                                     | 64 karakter hex. Berbeda untuk tiap environment.                                                                                                                                                      |
| `SITE_URL`                      | Disarankan                           | Domain frontend                                            | `https://<frontend>.vercel.app` (dipakai untuk `url` pada JSON-LD; bila kosong dipakai `CORS_ORIGINS` pertama)                                                                                        |
| `TURNSTILE_ENABLED`             | **Ya, harus `true`**                 | Anda                                                       | `true` (di lokal boleh `false`)                                                                                                                                                                       |
| `TURNSTILE_SECRET_KEY`          | **Ya**                               | Cloudflare Turnstile                                       | secret key widget                                                                                                                                                                                     |
| `RESEND_API_KEY`                | **Ya**                               | Resend                                                     | `re_xxxx`                                                                                                                                                                                             |
| `MAIL_FROM`                     | **Ya**                               | Domain yang sudah diverifikasi di Resend                   | `Jesi Laundry <noreply@domain.id>`                                                                                                                                                                    |
| `INQUIRY_NOTIFY_TO`             | **Ya**                               | Email pemilik                                              | `owner@domain.id` (1 sampai 5 alamat, pisahkan koma)                                                                                                                                                  |
| `CLOUDINARY_CLOUD_NAME`         | **Ya** (ketiganya bersama)           | Cloudinary                                                 | nama cloud                                                                                                                                                                                            |
| `CLOUDINARY_API_KEY`            | **Ya**                               | Cloudinary                                                 | angka                                                                                                                                                                                                 |
| `CLOUDINARY_API_SECRET`         | **Ya**                               | Cloudinary                                                 | secret                                                                                                                                                                                                |
| `CLOUDINARY_FOLDER`             | Tidak (default `jesi-laundry`)       | Anda                                                       | `jesi-laundry`                                                                                                                                                                                        |
| `SESSION_COOKIE_NAME`           | Tidak (default `jl_session`)         | Anda                                                       | `jl_session`                                                                                                                                                                                          |
| `SESSION_TTL_DAYS`              | Tidak (default `7`)                  | Anda                                                       | `7` (1 sampai 30)                                                                                                                                                                                     |
| `COOKIE_SAMESITE`               | Tidak (default `lax`)                | Anda                                                       | `lax`, atau `none` (selalu disertai `Secure`) bila tanpa proxy                                                                                                                                        |
| `COOKIE_DOMAIN`                 | Tidak                                | Anda                                                       | kosong (host-only). Isi `.domain.id` hanya bila frontend dan API satu domain terdaftar.                                                                                                               |
| `CRON_SECRET`                   | **Ya**                               | `openssl rand -hex 32`                                     | 64 karakter hex (minimal 32 karakter)                                                                                                                                                                 |
| `INQUIRY_RETENTION_SPAM_DAYS`   | Tidak (default `30`)                 | Anda                                                       | `30`                                                                                                                                                                                                  |
| `INQUIRY_RETENTION_CLOSED_DAYS` | Tidak (default `365`)                | Anda                                                       | `365`                                                                                                                                                                                                 |

Catatan:

- Vercel memberi `NODE_ENV=production` juga pada deployment **Preview**, sehingga aturan produksi (Turnstile, Resend, Cloudinary, `CRON_SECRET`) berlaku di sana juga. Untuk Preview isi kunci uji (misalnya kunci uji Turnstile dari Cloudflare). Hal ini diverifikasi pada deployment Preview pertama.
- **`CLIENT_IP_HEADER` menentukan dari header mana alamat IP pengunjung dibaca**, yang menjadi kunci semua pembatas laju (login, formulir kontak, API publik), hash IP di audit dan inquiry, dan `remoteip` untuk Turnstile. Header yang benar di belakang rewrite frontend belum diketahui dan harus diukur di Preview (checklist go-live), jadi produksi tidak punya nilai bawaan dan menolak start tanpa nilai ini. Header yang dipilih dibaca sendiri: bila kosong atau bukan alamat IP yang sah, yang dipakai adalah alamat socket, tidak pernah header lain yang bisa dipalsukan.
- `TURNSTILE_ENABLED=false` tidak bisa dipakai di produksi, dan tanpa `RESEND_API_KEY`, `MAIL_FROM`, atau `INQUIRY_NOTIFY_TO` aplikasi menolak start di produksi.
- Secret GitHub untuk migrasi produksi (`PRODUCTION_DATABASE_URL_UNPOOLED`) dijelaskan di `docs/CI_CD.md`; itu bukan variabel Vercel.

## 4. Vercel

### 4.1 Proyek API (repositori ini)

1. Vercel, **Add New → Project**, impor repositori GitHub ini.
2. **Root Directory**: `server/` bila repositori berisi monorepo, atau akar repositori bila hanya berisi API.
3. Framework Preset: Other. Tidak perlu `build` script (Vercel mendeteksi Express dari `src/index.ts`). Versi Node mengikuti `engines` (24.x).
4. Isi variabel lingkungan (bagian 3) per environment:

| Environment                    | Branch Neon | `DATABASE_URL`                             | Catatan                                                               |
| ------------------------------ | ----------- | ------------------------------------------ | --------------------------------------------------------------------- |
| **Production**                 | `main`      | connection string **pooled** branch `main` | Semua kunci "Wajib di produksi", dengan kunci asli                    |
| **Preview**                    | `dev`       | pooled branch `dev`                        | `NODE_ENV` juga `production`; pakai kunci uji untuk layanan eksternal |
| **Development** (`vercel dev`) | `dev`       | pooled branch `dev`                        |                                                                       |

5. **Region**: `vercel.json` sudah berisi `"regions": ["sin1"]` (Singapura), sama dengan region Neon (`ap-southeast-1`). Bila proyek Neon pindah ke `ap-southeast-2`, ganti ke `syd1`. Paket Hobby hanya boleh satu region.
6. **Cron**: `vercel.json` menjadwalkan `0 19 * * *` (02:00 WIB) ke `/api/v1/internal/cron/cleanup`. Vercel mengirim `CRON_SECRET` sebagai `Authorization: Bearer <secret>`; isi `CRON_SECRET` di environment Production (bagian 9.5).
7. Vercel membangun dan men-deploy otomatis setiap push ke `main`. **Vercel tidak pernah menjalankan migrasi** (bagian 9).

### 4.2 Proyek frontend: proxy `/api`

Frontend dan API berada di host `*.vercel.app` yang berbeda. Agar cookie sesi admin bekerja, frontend meneruskan `/api/*` ke proyek API lewat rewrite Vercel, sehingga browser hanya bicara ke host frontend (cookie `SameSite=Lax`, host-only). `vercel.json` di **repositori frontend**:

```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://<api-project>.vercel.app/api/:path*" }
  ],
  "headers": [
    {
      "source": "/api/:path*",
      "headers": [{ "key": "x-vercel-enable-rewrite-caching", "value": "0" }]
    }
  ]
}
```

Header kedua mematikan cache ganda (frontend dan API sama-sama men-cache GET publik). Keputusannya ada di `docs/PLAN.md` D8; nama header dan cara memasangnya harus dicocokkan dengan dokumentasi Vercel terbaru saat deploy, dan efeknya diperiksa lewat header `x-vercel-cache` pada deployment Preview.

Aturan terkait:

- `CORS_ORIGINS` di proyek API harus berisi **origin frontend yang persis** (skema, host, tanpa `/` di akhir). Tanpa itu setiap penulisan admin ditolak 403 oleh pemeriksaan `Origin`, walaupun request lewat proxy.
- Pakai `COOKIE_SAMESITE=lax` dan biarkan `COOKIE_DOMAIN` kosong. `COOKIE_SAMESITE=none` hanya cadangan bila browser bicara langsung ke host API.
- Origin Preview frontend berubah di setiap deploy; `CORS_ORIGINS` environment Preview dan tujuan rewrite harus mengikutinya.
- Alamat IP pengunjung dibaca dari header yang Anda pilih lewat `CLIENT_IP_HEADER`. **Go-live ditahan sampai header itu terukur di Preview** (checklist go-live): bila API hanya melihat alamat proxy frontend, semua pengunjung berbagi satu batas laju, sehingga lima login gagal dari siapa pun mengunci login admin dan lima kiriman formulir per jam menutup formulir kontak untuk semua orang.

## 5. Dokumentasi API (OpenAPI)

[`docs/openapi.json`](docs/openapi.json) adalah dokumen OpenAPI 3.1 yang memuat **seluruh 100 operasi** (publik, auth, admin, cron): parameter, isi request, bentuk respons, kode galat, peran yang boleh memanggil, dan peringatan `meta.warnings`. Dokumen ini dibuat dari skema Zod yang sama dengan yang dipakai API, dan tes memastikan tidak ada yang tertinggal atau berbeda. Setelah mengubah sebuah endpoint, jalankan `npm run docs:openapi` dan commit hasilnya.

**Mengimpor ke Bruno**: **Collections → Import Collection → OpenAPI** (pilih `docs/openapi.json`), pilih folder tujuan. **Mengimpor ke Postman**: **Import →** tarik `docs/openapi.json` ke jendela, pilih "Generate a Postman Collection". (Nama menu dapat sedikit berbeda antarversi.) Di keduanya, setelah impor:

1. Ganti URL server ke `http://localhost:3000/api/v1` (lokal) atau URL API produksi, dan simpan sebagai variabel environment.
2. Panggil `POST /admin/auth/login` dahulu. Sesi dibawa oleh cookie `jl_session` (aktifkan penyimpanan cookie: cookie jar Postman, atau pengaturan cookie Bruno).
3. **Setiap permintaan tulis admin (POST, PUT, PATCH, DELETE, termasuk login) harus membawa header `Origin`** yang persis salah satu isi `CORS_ORIGINS` (lokal: `http://localhost:5173`). Klien non-browser tidak mengirimnya sendiri; tanpa itu jawabannya 403. Tambahkan sebagai header tetap pada koleksi.
4. Cookie berlaku untuk path `/api/v1/admin`, jadi panggilan publik tidak membawanya.

## 6. Mengisi data lewat API admin

Panel admin frontend belum ada, jadi data bisnis diisi langsung lewat API admin dengan Bruno atau Postman (bagian 5). Seed produksi sengaja hanya membuat akun OWNER; **tidak ada data contoh di produksi**. Semua nama operasi di bawah ada di `docs/openapi.json`.

Urutan yang disarankan (OWNER untuk langkah 2 sampai 4):

1. **Masuk**: `POST /admin/auth/login` dengan `{ "email", "password" }` dan header `Origin`. Setelah itu ganti password awal dengan `PATCH /admin/auth/password`.
2. **Profil bisnis**: `PATCH /admin/site` (membuat profil bila belum ada; `name`, `whatsappNumber`, dan teks bahasa default di `translations.id` wajib). Isi juga `phone`, `email`, tautan sosial (https, domain resmi platform), `foundedYear`. Teks yang bergantung bahasa (`tagline`, `about`, `whatsappGreeting`, `metaTitle`, `metaDescription`) masuk ke `translations`, satu entri per bahasa (lihat bagian 6.1). Sampai profil dibuat, `/site` publik menjawab 404.
3. **Gambar** (logo, foto outlet, layanan, galeri): `POST /admin/media/sign` mengembalikan tanda tangan, unggah langsung dari klien ke Cloudinary (`POST https://api.cloudinary.com/v1_1/<cloudName>/image/upload` dengan `file`, `api_key`, `timestamp`, `signature`, `folder`), lalu `POST /admin/media` dengan `publicId` hasil unggahan. Id media dipakai sebagai `logoId`, `photoId`, `imageId`, dan seterusnya.
4. **Outlet**: `POST /admin/outlets` (alamat, `latitude`, `longitude`, `googlePlaceId`, `googleMapsUrl`, `phone`, `whatsappNumber`, `photoId`). Outlet aktif pertama otomatis menjadi utama. Lalu `PUT /admin/outlets/{id}/operating-hours` (7 hari, format `HH:mm`, tutup tengah malam ditulis `23:59`) dan `POST /admin/outlets/{id}/service-areas` untuk area antar-jemput.
5. **Katalog** (OWNER atau EDITOR): `POST /admin/service-categories`, lalu `POST /admin/services` (`categoryId`, `imageId`, `isFeatured`, dan `translations` berisi `name`, `summary`, `description`), lalu harga per layanan dengan `POST /admin/services/{id}/prices` (`translations` berisi `label` dan `note`, `unit` salah satu dari `KG`, `ITEM`, `PAIR`, `SQUARE_METER`, `SET`, `price` dalam Rupiah bulat, `isStartingPrice`, `minQuantity`, `turnaroundHours`). Layanan aktif tanpa harga aktif tetap disimpan, tetapi respons membawa `meta.warnings`.
6. **Konten lain**: `POST /admin/faqs`, `POST /admin/testimonials`, `POST /admin/gallery`, `POST /admin/promotions` (tanggal ISO 8601 dengan offset, misalnya `2026-12-01T00:00:00+07:00`). Urutan tampil diatur dengan endpoint `…/reorder`.
7. **Periksa hasilnya** di API publik: `GET /site?lang=id`, `/outlets`, `/service-categories`, `/services`, `/faqs`. Perubahan tampil dalam sekitar 60 detik (cache CDN).

### 6.1 Dua bahasa (Indonesia dan Inggris) dan menambah bahasa baru

Teks yang tampil ke pengunjung disimpan per bahasa di tabel terjemahan (satu tabel per entitas, mis. `service_translations`), dengan kode bahasa berupa teks biasa (`id`, `en`), **bukan enum**, sehingga bahasa baru tidak butuh migrasi. Harga, angka, slug, URL, telepon, koordinat, dan gambar tetap di tabel utama dan sama untuk semua bahasa.

- **Bahasa default** (`id`) wajib ada di setiap entitas; bahasa lain boleh kosong dan di API publik jatuh ke bahasa default dengan penanda `fallback: true` (per item) dan `meta.fallback`.
- **API publik** memilih bahasa lewat `?lang=en`. Header `Accept-Language` **diabaikan** (satu URL = satu bahasa, cache CDN aman tanpa `Vary`). **Frontend wajib selalu mengirim `?lang=`**. Bahasa yang tidak didukung dijawab `400 VALIDATION_ERROR`. `GET /locales` menampilkan bahasa yang didukung dan bahasa default.
- **API admin** membaca dan menulis semua bahasa sekaligus lewat `translations`: `{ "id": { … }, "en": { … } }`. Satu permintaan = satu transaksi (bersama baris audit). Satu bahasa dihapus dengan `DELETE /admin/<entitas>/{id}/translations/{locale}` (bahasa default tidak bisa dihapus).
- Pesan galat API tetap berbasis kode yang stabil (`error.code`); frontend yang menerjemahkan teksnya. Email notifikasi inquiry ke pemilik selalu memakai bahasa default.
- `npm run db:seed:sample` mengisi konten contoh dalam bahasa Indonesia dan Inggris. `npm run db:seed` (OWNER saja) tidak berubah.

**Menambah bahasa baru, langkah demi langkah** (contoh Prancis, `fr`):

1. Tambahkan satu entri ke `LOCALES` di `src/core/i18n/locales.ts`: `{ code: 'fr', name: 'Français' }`. Itu satu-satunya perubahan kode; tidak ada perubahan skema dan tidak ada migrasi.
2. Deploy. `GET /locales` kini memuat `fr`, `?lang=fr` diterima, dan API admin menerima `fr` di `translations`.
3. Isi terjemahan lewat API admin (`PATCH /admin/<entitas>/{id}` dengan `translations: { "fr": { … } }`). Item tanpa teks Prancis tampil dalam bahasa default (`fallback: true`) sampai diterjemahkan.
4. Tambahkan bahasa itu ke pemilih bahasa di frontend.

Contoh login dengan `curl`:

```bash
curl -i -c cookies.txt -X POST "$API/admin/auth/login" \
  -H 'Content-Type: application/json' -H "Origin: $FRONTEND_ORIGIN" \
  -d '{"email":"owner@domain.id","password":"…"}'

curl -b cookies.txt -X PATCH "$API/admin/site" \
  -H 'Content-Type: application/json' -H "Origin: $FRONTEND_ORIGIN" \
  -d '{"name":"Jesi Laundry","whatsappNumber":"0812-0000-0000"}'
```

`$API` berakhir di `/api/v1`. Peran: OWNER boleh semuanya; EDITOR mengelola katalog, testimoni, galeri, FAQ, promosi, area antar-jemput, media, dan inquiry, tetapi tidak profil bisnis, outlet, akun admin, log audit, atau menghapus inquiry. Setiap operasi menyebut perannya di dokumentasi.

## 7. Retensi data pribadi

Pesan dari formulir kontak (`Inquiry`) memuat data pribadi, jadi disimpan seminimal mungkin (UU PDP No. 27/2022). Cron harian (`/api/v1/internal/cron/cleanup`, 02:00 WIB) menghapus:

- inquiry berstatus **`SPAM`** yang tidak berubah selama **30 hari**;
- inquiry berstatus **`CLOSED`** yang tidak berubah selama **365 hari**;
- sesi admin yang sudah kedaluwarsa.

Usia dihitung dari **perubahan terakhir**, bukan dari saat dibuat, sehingga inquiry yang baru saja ditutup tidak langsung terhapus. Status lain (`NEW`, `CONTACTED`, `CONVERTED`) tidak pernah dihapus otomatis. Periode bisa diubah lewat `INQUIRY_RETENTION_SPAM_DAYS` dan `INQUIRY_RETENTION_CLOSED_DAYS`. Tidak ada penghapusan otomatis untuk log audit (keputusan pemilik). Untuk permintaan penghapusan data oleh pemilik data, OWNER dapat menghapus satu inquiry dengan `DELETE /admin/inquiries/{id}`; baris audit hanya menyimpan statusnya, tanpa nama, telepon, email, atau pesan. Alamat IP mentah tidak pernah disimpan, hanya hash-nya (dengan `IP_HASH_SALT`), dan hash itu tidak pernah dikembalikan oleh API.

## 8. CI

GitHub Actions (`.github/workflows/ci.yml`) menjalankan lint, typecheck, `docs:openapi:check`, dan `npm run test:unit` pada setiap push dan pull request ke `main`. **Tes integrasi tidak dijalankan di CI**; jalankan `npm test` di laptop sebelum push. Migrasi produksi hanya dijalankan manual lewat workflow itu juga. Daftar secret, langkah pembuatannya, dan alasan rancangannya ada di [`docs/CI_CD.md`](docs/CI_CD.md).

## 9. Runbook

### 9.1 Deploy pertama

Prasyarat: proyek Neon dengan branch `main`, proyek Vercel (bagian 4), repositori GitHub dengan secret `PRODUCTION_DATABASE_URL_UNPOOLED` (`docs/CI_CD.md`), dan `npm test` hijau di laptop.

1. **Isi environment Production di Vercel** (bagian 3). Jangan deploy dulu bila belum lengkap: di produksi aplikasi menolak start tanpa kunci yang wajib.
2. **Terapkan migrasi ke produksi**: GitHub, tab **Actions → CI → Run workflow**, branch `main`, centang `migrate_production`, ketik `migrate-production`. Tunggu job `verify`, lalu job `migrate-production` (log "Show the migration status" menampilkan migrasi yang tertunda).
3. **Buat akun OWNER pertama** dari laptop, mengarah ke branch `main`. Isi nilai lewat prompt agar tidak masuk riwayat shell:

   ```bash
   read -rs 'DATABASE_URL?DATABASE_URL produksi (pooled): ' && export DATABASE_URL
   read -r  'SEED_ADMIN_EMAIL?Email OWNER: '                && export SEED_ADMIN_EMAIL
   read -rs 'SEED_ADMIN_PASSWORD?Password OWNER (12+ karakter): ' && export SEED_ADMIN_PASSWORD
   npm run db:seed
   unset DATABASE_URL SEED_ADMIN_EMAIL SEED_ADMIN_PASSWORD
   ```

   (Sintaks `read` di atas untuk zsh; di bash pakai `read -rs -p 'DATABASE_URL produksi: ' DATABASE_URL` dan seterusnya.) Layar menampilkan `Target database: <host>/<database>`: **periksa bahwa itu host branch `main`** sebelum melanjutkan. Seed ini hanya membuat satu akun OWNER; ia tidak membuat profil, outlet, layanan, atau data contoh apa pun, dan tidak mengubah akun yang sudah ada. **Jangan** menjalankan `db:seed:sample` ke produksi (perintah itu juga menolak bila `NODE_ENV=production`).

4. **Deploy**: push ke `main` (atau **Redeploy** di Vercel).
5. **Uji cepat**: `GET $API/health` menjawab `{"data":{"status":"ok","db":"up"}}`. `GET $API/site` menjawab 404 sampai profil bisnis dibuat. Masuk dengan akun OWNER (bagian 6), ganti password, lalu isi data (bagian 6). Setelah itu jalankan checklist go-live (bagian 10).

### 9.2 Deploy rutin

1. `npm test` hijau di laptop (tes integrasi tidak ada di CI).
2. Push ke `main`; tunggu CI hijau. Vercel men-deploy otomatis.
3. Bila ada migrasi baru, ikuti urutan di bagian 9.4 (jalankan workflow migrasi **sebelum** atau **setelah** deploy, tergantung jenis perubahan).
4. Bila endpoint berubah, `docs/openapi.json` sudah ikut ter-commit (CI memeriksanya).
5. Periksa `GET /health` dan lihat log Vercel beberapa menit setelah deploy.

### 9.3 Rollback

- **Kode**: di Vercel, tab **Deployments**, pilih deployment sehat sebelumnya, **Promote to Production** (atau Instant Rollback). Tidak butuh build ulang.
- **Database**: **tidak ada migrasi "turun"**. Migrasi yang sudah diterapkan tidak diubah dan tidak dibatalkan; perbaiki ke depan dengan migrasi baru. Karena itu aturan 9.4 penting: kode versi lama harus tetap jalan terhadap skema baru.
- **Bila data rusak**: Neon menyediakan pemulihan ke titik waktu sebelumnya (restore branch). Periksa batas retensi riwayat pada paket Neon Anda, dan buat branch dari titik waktu itu untuk membandingkan sebelum menimpa `main`.

### 9.4 Aturan "expand lalu contract"

Vercel men-deploy kode begitu `main` berubah, sedangkan migrasi dijalankan manual. Selalu ada saat ketika kode lama berjalan di skema baru, atau kode baru di skema lama. Karena itu perubahan skema harus kompatibel ke belakang:

- **Menambah** kolom atau tabel (expand): jalankan migrasi **dulu**, lalu deploy kode yang memakainya. Kolom baru harus boleh kosong atau punya default, agar kode lama tetap bisa menulis.
- **Menghapus atau mengganti nama** kolom (contract): lakukan dalam dua rilis. Rilis 1: deploy kode yang tidak lagi membaca atau menulis kolom itu. Rilis 2: jalankan migrasi penghapusan.
- **Mengubah tipe atau aturan** (misalnya `NOT NULL`): tambahkan kolom baru, salin data, pindahkan kode, baru hapus yang lama.
- Jangan pernah mengubah migrasi yang sudah diterapkan; selalu buat migrasi baru.

### 9.5 Memutar `CRON_SECRET`

1. Buat nilai baru: `openssl rand -hex 32`.
2. Vercel, Settings, Environment Variables: ubah `CRON_SECRET` untuk **Production**.
3. **Redeploy** produksi (variabel baru hanya berlaku untuk deployment baru). Vercel lalu mengirim nilai baru pada panggilan cron berikutnya.
4. Periksa: `curl -i -H "Authorization: Bearer <nilai-baru>" $API/internal/cron/cleanup` menjawab 200 dengan hitungan `{ expiredSessions, spamInquiries, closedInquiries }`, dan nilai lama menjawab 401. Perhatikan bahwa panggilan ini benar-benar menjalankan pembersihan (aman diulang).
5. Hapus nilai baru dari riwayat shell.

### 9.6 Memulihkan akun OWNER (lupa password atau terkunci)

```bash
npm run admin:reset-password -- --email owner@domain.id [--activate]
```

Perintah ini meminta password baru dua kali tanpa menampilkannya (12 sampai 128 karakter), mengakhiri semua sesi akun itu, dan `--activate` mengaktifkan kembali akun yang dinonaktifkan. Untuk skrip: `--password-stdin` (wajib bersama `--yes`).

**Periksa host database di layar konfirmasi.** Sebelum mengubah apa pun, perintah menampilkan `Database: <host>/<database>` dan akun tujuan, lalu meminta Anda mengetik `yes`. Hostnya diambil dari `DATABASE_URL`, yang di laptop biasanya menunjuk ke branch `dev`. Untuk memulihkan akun **produksi**, arahkan secara sadar (nilai dari prompt, bukan dari riwayat shell):

```bash
read -rs 'DATABASE_URL?DATABASE_URL produksi (pooled): ' && export DATABASE_URL
npm run admin:reset-password -- --email owner@domain.id --activate
unset DATABASE_URL
```

Bandingkan host di layar dengan host branch `main` di Neon Console sebelum mengetik `yes`. Bila hostnya branch `dev`, jawab bukan `yes`: tidak ada yang berubah.

## 10. Checklist go-live

Centang semuanya sebelum memberi tahu pelanggan.

**Domain dan cookie**

- [ ] `CORS_ORIGINS` (Production) berisi origin frontend produksi yang persis; `SITE_URL` diisi.
- [ ] `COOKIE_SAMESITE=lax`, `COOKIE_DOMAIN` kosong, dan rewrite `/api/*` di proyek frontend sudah berfungsi.
- [ ] Cookie produksi memiliki atribut `Secure`: `curl -i` ke login produksi menunjukkan `Set-Cookie: jl_session=…; Path=/api/v1/admin; HttpOnly; Secure; SameSite=Lax`.
- [ ] Tulis admin dari frontend berhasil (bukan 403), tanda bahwa `Origin` cocok dengan `CORS_ORIGINS`.

**IP pengunjung dan pembatas laju**

- [ ] **GO-LIVE DITAHAN sampai `CLIENT_IP_HEADER` terukur di Preview.** Cara mengukur: (1) deploy Preview dengan `CLIENT_IP_HEADER=x-real-ip` (apa pun nilainya; aplikasi menolak start tanpa nilai); (2) lewat domain frontend, lakukan satu atau dua login salah dari dua jaringan berbeda (misalnya Wi-Fi dan data seluler); (3) di log Vercel cari baris `Failed admin login`: field `ipSources` berisi hash tiap sumber (`x-real-ip`, `x-forwarded-for`, `x-vercel-forwarded-for`, `socket`; `null` berarti header tidak ada, `invalid` berarti bukan alamat IP). Header yang benar adalah yang hash-nya **berbeda antara kedua jaringan** dan stabil untuk jaringan yang sama; sumber yang hash-nya sama di kedua jaringan adalah alamat proxy, bukan pengunjung; (4) isi `CLIENT_IP_HEADER` dengan header itu di Production dan Preview, deploy ulang; (5) ulangi enam login salah dari satu jaringan: jaringan lain tetap bisa login (tidak ikut 429).
- [ ] Pembatas laju memakai tabel `rate_limit_counters` di Neon (tanpa Redis, tanpa env tambahan). **Pastikan tabel itu ada di database produksi sebelum go-live**: migrasi `init` diubah setelah dibuat, dan `migrate deploy` tidak menjalankan ulang migrasi yang sudah tercatat. Bila produksi belum pernah dimigrasi, `migrate deploy` membuat semuanya. Bila sudah, jalankan sekali `CREATE TABLE "rate_limit_counters" ("key" VARCHAR(200) PRIMARY KEY, "count" INTEGER NOT NULL, "expires_at" TIMESTAMPTZ(6) NOT NULL); CREATE INDEX "rate_limit_counters_expires_at_idx" ON "rate_limit_counters"("expires_at");` atau kosongkan branch dan terapkan ulang. Uji: enam login salah berturut-turut menghasilkan 429 dengan `Retry-After`.
- [ ] Ketahui perilaku saat database tidak terjangkau: login **gagal tertutup** (429, tidak ada yang bisa masuk), sedangkan formulir kontak **gagal terbuka** (tetap melayani, dengan peringatan di log). API publik memakai pembatas per instance di memori (tanpa database), jadi tidak terpengaruh.
- [ ] Cache: `x-vercel-cache` pada GET publik lewat frontend tidak menumpuk dua lapis (D8 di `docs/PLAN.md`); respons admin dan auth selalu `no-store`.

**Formulir kontak dan email**

- [ ] Kunci Turnstile asli dibuat di Cloudflare untuk domain frontend; `TURNSTILE_SECRET_KEY` diisi, `TURNSTILE_ENABLED=true`, dan frontend memakai site key yang sama.
- [ ] **Batasi hostname widget Turnstile di Cloudflare ke domain frontend** (Widget, Hostname Management). Tanpa itu site key yang publik bisa ditanam di halaman lain untuk memperoleh token yang valid.
- [ ] Domain pengirim diverifikasi di Resend; `MAIL_FROM` memakai domain itu (bukan `onboarding@resend.dev`, yang hanya mengirim ke akun Resend); `INQUIRY_NOTIFY_TO` berisi email pemilik.
- [ ] Kirim satu inquiry nyata lewat frontend: tersimpan (`NEW`), email diterima, dan `notifiedAt` terisi.

**Layanan dan data**

- [ ] Akun Cloudinary produksi: tiga kredensial diisi; unggah satu gambar lewat alur sign, unggah, register (bagian 6) berhasil.
- [ ] `IP_HASH_SALT` dan `CRON_SECRET` unik untuk produksi (`openssl rand -hex 32`), tidak dipakai ulang di environment lain.
- [ ] OWNER dibuat (9.1), password awal sudah diganti, `SEED_ADMIN_PASSWORD` tidak tersisa di riwayat shell.
- [ ] Data bisnis asli diisi lewat API admin: WhatsApp, telepon, email, tautan sosial, alamat, koordinat, Google Place ID, jam buka, area antar-jemput (bagian 6; seed tidak memakai placeholder di produksi).
- [ ] Layanan dan harga asli diisi; tidak ada layanan aktif tanpa harga (`meta.warnings`).
- [ ] Kunci Google Maps (Embed API) dibuat untuk frontend dan dibatasi ke domainnya; backend tidak menyimpan kunci Maps.

**Operasional**

- [ ] **Aktifkan Deployment Protection untuk Preview** di Vercel (Settings, Deployment Protection): deployment Preview memakai kunci uji dan database `dev`, tetapi tetap berjalan dengan aturan produksi dan dapat dijangkau publik. Pastikan password akun OWNER di database `dev` kuat (12 karakter atau lebih, tidak dipakai di tempat lain).
- [ ] Log permintaan tidak memuat data pribadi: satu baris log hanya berisi metode, path tanpa query string, id permintaan, dan status; tidak ada IP, lokasi, atau user agent (hash IP hanya ada pada baris login gagal).
- [ ] Hardening berikutnya (tidak menahan go-live): pin Actions di `.github/workflows/ci.yml` ke SHA commit, atau aktifkan Dependabot untuk GitHub Actions, karena tag versi bisa dipindahkan oleh pemiliknya.
- [ ] Migrasi diterapkan ke `main` (9.1) dan `GET /health` menjawab `ok`.
- [ ] Login berhasil di deployment Vercel (memastikan biner argon2 berjalan di sana).
- [ ] Log cron diperiksa: setelah 02:00 WIB pertama (19:00 UTC), log Vercel untuk `/api/v1/internal/cron/cleanup` menunjukkan jawaban 200 dan baris `Cleanup finished` dengan hitungan. Cron juga bisa dipicu manual dari halaman Cron Jobs proyek Vercel (bila tombolnya tersedia di paket Anda), atau dengan `curl` seperti di 9.5.
- [ ] Retensi inquiry sudah dikonfirmasi: 30 hari (`SPAM`) dan 365 hari (`CLOSED`).
- [ ] Region `sin1` aktif (`vercel.json`), sejalan dengan Neon `ap-southeast-1`.
- [ ] `npm test` hijau di laptop pada commit yang dirilis; CI hijau.
- [ ] Anda tahu cara rollback (9.3) dan cara memulihkan OWNER (9.6).
