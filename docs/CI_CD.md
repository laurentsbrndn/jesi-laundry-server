# CI/CD: GitHub Actions, secret, dan deploy

Dokumen ini untuk pemilik proyek. Isinya: apa yang dijalankan otomatis, **satu** secret GitHub yang harus dibuat (nama persis), langkah membuatnya, cara menjalankan migrasi produksi, dan jalur upgrade bila CI kelak ingin menjalankan tes integrasi. Workflow-nya ada di `.github/workflows/ci.yml`.

## Ringkasan

| Kejadian                                                                                   | Yang terjadi                                                                                                            |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Push ke `main` atau pull request ke `main`                                                 | Job `verify`: `npm ci`, lint, typecheck, `docs:openapi:check`, `npm run test:unit`                                      |
| Anda menjalankan workflow CI **secara manual** dengan kotak `migrate_production` dicentang | Job `verify` jalan dulu; kalau hijau, job `migrate-production` menjalankan `prisma migrate deploy` ke database produksi |
| Push ke `main`                                                                             | Vercel membangun dan men-deploy sendiri. **Vercel tidak pernah menjalankan migrasi.**                                   |

Migrasi produksi sengaja **tidak otomatis** (alasannya di bagian "Kenapa manual").

## Tes integrasi TIDAK dijalankan di CI

CI hanya menjalankan `npm run test:unit`: seluruh tes yang tidak butuh database (sekitar 1.100 tes, `tests/integration` dikecualikan). Tes integrasi (sekitar 420 tes, dijalankan terhadap branch Neon `test`) **tidak dijalankan di CI**. Karena itu:

> **Jalankan `npm test` (suite penuh, termasuk tes integrasi) di laptop Anda sebelum setiap push ke `main`.** CI yang hijau berarti lint, typecheck, dokumen OpenAPI, dan tes tanpa database lulus; tidak berarti perilaku terhadap database sudah teruji.

Alasannya jarak: runner GitHub berada jauh dari Neon di Singapura, dan setiap tes integrasi melakukan puluhan round trip database (data diperiksa dan di-reset sebelum tiap tes). Suite penuh dari laptop Anda (setelah reset dipercepat, lihat tabel di bawah) memakai 6 sampai 11 menit tergantung kecepatan Neon saat itu (342 dan 635 detik pada dua run terakhir); dari runner GitHub latensinya jauh lebih tinggi. Angka CI belum pernah diukur dan sengaja tidak ditebak di sini. Dengan satu branch `test` bersama, dua suite juga tidak boleh berjalan bersamaan, yang tidak bisa dijamin oleh CI untuk run dari laptop.

Yang terukur dari laptop (latensi satu round trip ke Neon sekitar 31 ms):

| Pengukuran                                               | Hasil                                                                                                    |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `npm run test:unit` (78 file, 1.121 tes, tanpa database) | sekitar 7 sampai 9 detik                                                                                 |
| `npm run lint`                                           | sekitar 6 detik                                                                                          |
| Reset database sebelum setiap tes integrasi              | 19 round trip (591 ms) diturunkan menjadi 4 (163 ms)                                                     |
| `npm test` penuh (101 file, 1.543 tes)                   | sebelum: 905 dan 972 detik (dua run pada hari yang sama, database sedang lambat); sesudah: **342 detik** |

`timeout-minutes: 15` pada job `verify` adalah batas longgar untuk instalasi ditambah langkah di atas; perkecil setelah run pertama di GitHub menunjukkan durasi sebenarnya.

### Jalur upgrade: menjalankan tes integrasi di CI

Bila suatu hari tes integrasi ingin dijalankan di CI, jalur yang direkomendasikan adalah **Postgres service container** di runner (database berjalan di mesin yang sama, jadi latensinya hampir nol), bukan Neon. Yang perlu dikerjakan, sebagai sub-fase tersendiri yang harus Anda setujui dulu:

1. Menambah `services: postgres:` pada job CI, lengkap dengan healthcheck, dan menjalankan `prisma migrate deploy` ke database itu.
2. Membuat klien database tes (dan aplikasi yang diuji) bisa memakai `@prisma/adapter-pg` untuk Postgres biasa, lewat satu saklar env, karena `@prisma/adapter-neon` hanya bisa bicara ke endpoint Neon. Ini menyentuh `src/core/db/prisma.ts` dan `tests/helpers/db.ts`.
3. Menjalankan `npm test` (bukan hanya `test:unit`) di CI. Tanpa antrean `neon-test-branch`, karena tiap run punya database sendiri.

Konsekuensi: CI lalu menguji terhadap Postgres biasa, bukan Neon asli (perilaku pooler dan driver bisa berbeda). Menjalankan `npm test` terhadap branch Neon dari laptop tetap berguna sebelum rilis.

## Daftar secret dan variabel GitHub

Dibuat di: repositori GitHub, **Settings → Secrets and variables → Actions**.

### Repository secrets

| Nama persis                        | Dipakai oleh                                       | Isi                                                                     | Sumber                                                                                                              |
| ---------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `PRODUCTION_DATABASE_URL_UNPOOLED` | job `migrate-production` (dua langkah Prisma saja) | Connection string **langsung (tanpa `-pooler`)** branch Neon **`main`** | Neon Console, **Branches**, branch `main`, **Connect**, **matikan** centang "Connection pooling", salin string-nya. |

Hanya satu secret. Job `verify` tidak memakai secret apa pun dan tidak menyentuh database.

### Variabel (tab "Variables")

**Tidak ada.**

### Yang TIDAK boleh dilakukan

- Jangan membuat secret `TEST_DATABASE_URL` di GitHub: CI tidak menjalankan tes integrasi, dan isi database branch itu **dihapus** oleh tes.
- Jangan membuat secret bernama `DATABASE_URL` untuk job mana pun.
- Jangan menaruh nilai-nilai ini di repositori, di issue, atau di log.

## Langkah pembuatan (pertama kali)

1. **Pastikan repositori GitHub sudah berisi kode ini** (Anda yang melakukan push; saya tidak melakukannya).
2. **Ambil URL langsung branch `main`**: Neon Console, branch `main`, **Connect**, matikan "Connection pooling", pilih role dan database, salin. Bentuknya `postgresql://role:password@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require` (host **tanpa** `-pooler`).
3. **Buat secret**: GitHub, repositori, **Settings → Secrets and variables → Actions → New repository secret**. Name: `PRODUCTION_DATABASE_URL_UNPOOLED`. Secret: tempel nilainya. **Add secret**.
4. **Periksa izin Actions**: **Settings → Actions → General**. "Actions permissions" harus mengizinkan Actions berjalan. Pada "Workflow permissions" pilih **Read repository contents and packages permissions** (workflow sudah meminta `contents: read` sendiri).
5. **Jalankan CI pertama**: push ke `main` (atau buka pull request), setelah `npm test` lulus di laptop. Buka tab **Actions** dan lihat job `verify`.

## Menjalankan migrasi produksi (manual)

Lakukan ini **setelah** perubahan skema ter-commit di `main`, CI-nya hijau, dan `npm test` lulus di laptop, dan **sebelum** (atau bersamaan dengan) deploy kode yang membutuhkannya (lihat "Urutan migrasi dan deploy").

1. GitHub, tab **Actions**, pilih workflow **CI** di kolom kiri, tombol **Run workflow**.
2. **Use workflow from**: pilih branch `main` (workflow menolak branch lain).
3. Centang `migrate_production`.
4. Pada `confirm` ketik persis `migrate-production`.
5. **Run workflow**. Job `verify` jalan dulu. Bila hijau, job `migrate-production` mulai: ia menampilkan status migrasi, lalu menjalankan `prisma migrate deploy`.
6. Baca log "Show the migration status of production" untuk melihat migrasi mana yang tertunda, dan log berikutnya untuk hasilnya.

Bila salah satu syarat tidak terpenuhi (kotak tidak dicentang, teks konfirmasi salah, branch bukan `main`), job migrasi dilewati (muncul abu-abu "skipped") dan database produksi tidak disentuh.

## Kenapa manual, dan cara beralih ke persetujuan GitHub

Rancangan awal: setiap push ke `main` menjalankan `migrate deploy`, di GitHub Environment `production` dengan **Required reviewers** supaya menunggu persetujuan Anda. Menurut dokumentasi GitHub (diperiksa 2026-10-22), di paket **Free, Pro, dan Team** _required reviewers_ dan _environment secrets_ hanya tersedia untuk **repositori publik**; repositori **privat** butuh paket yang lebih tinggi. Karena repositori ini (kemungkinan privat, akun gratis) tidak bisa memakainya, tombol persetujuan itu diganti dengan tiga pengaman yang tersedia di semua paket:

1. migrasi hanya jalan saat Anda **menekan tombol sendiri** (`workflow_dispatch`), tidak pernah otomatis;
2. Anda harus **mengetik kata konfirmasi** dan memilih branch `main`;
3. migrasi hanya jalan **setelah job `verify` hijau pada commit yang sama**, dalam satu run.

Konsekuensinya: secret produksi disimpan sebagai _repository secret_, jadi siapa pun yang punya akses tulis ke repositori bisa membuat workflow yang membacanya. Itu aman selama hanya Anda yang punya akses tulis; jangan menambahkan kolaborator tanpa memikirkan hal ini.

**Beralih ke persetujuan GitHub** (bila repositori dijadikan publik atau akun ditingkatkan): buka **Settings → Environments → New environment**, namai `production`. Bila opsi **Required reviewers** muncul, centang dan tambahkan akun Anda. Pindahkan secret `PRODUCTION_DATABASE_URL_UNPOOLED` ke environment itu (**Environment secrets**) dan hapus yang di tingkat repositori. Lalu di `.github/workflows/ci.yml`, pada job `migrate-production`, tambahkan satu baris `environment: production` (ada komentar penandanya). Setelah itu job menunggu persetujuan Anda sebelum bisa membaca secret.

## Urutan migrasi dan deploy

Vercel men-deploy kode begitu `main` berubah, sedangkan migrasi manual. Karena itu perubahan skema harus _kompatibel ke belakang_ (expand lalu contract):

- **Menambah** kolom atau tabel: jalankan migrasi **dulu**, baru deploy kode yang memakainya. Kode lama tetap jalan karena kolom baru tidak dipakainya.
- **Menghapus atau mengganti nama** kolom: deploy kode yang tidak lagi memakainya **dulu**, baru jalankan migrasi penghapusan di rilis berikutnya.
- Jangan pernah mengubah migrasi yang sudah diterapkan; buat migrasi baru.

## Cek tipe ala Vercel

Build Vercel untuk Express memeriksa tipe dengan resolver modul milik `@vercel/node`, bukan dengan `tsc` biasa. Resolver itu memanggil `ts.resolveModuleName` tanpa menyertakan format modul file yang mengimpor, sehingga di bawah `NodeNext` paket ganda (CJS dan ESM) diselesaikan dengan kondisi `require`. `helmet` memiliki `index.d.cts` dan `index.d.mts`; dari file ESM, `index.d.cts` membuat `helmet()` tidak bisa dipanggil (TS2349), jadi `tsc --noEmit` lokal lulus tetapi deploy gagal. Karena itu `tsconfig.json` memakai `paths` yang menunjuk `helmet` ke `index.d.mts`, dan `npm run typecheck` menjalankan juga `scripts/check-vercel-types.mjs`, yaitu emulasi resolver tersebut (bukan Vercel asli, tanpa dependensi baru) yang memeriksa semua file `src/` selain tes dan berhenti dengan exit code 1 beserta pesan yang jelas bila ada error. Bila penjaga ini gagal: baca error pertamanya; jika paketnya punya `.d.cts` dan `.d.mts` yang berbeda, tambahkan entri `paths` ke berkas tipe ESM-nya seperti untuk `helmet` (atau perbarui paketnya), lalu jalankan ulang `npm run typecheck`. Bila `tsc` gagal tetapi penjaga lulus, atau sebaliknya setelah `@vercel/node` berubah, sesuaikan skripnya agar tetap meniru resolver terbaru.

## Konfigurasi Vercel

- **Region fungsi**: `vercel.json` berisi `"regions": ["sin1"]` (Singapura). Branch Neon berada di `ap-southeast-1` (Singapura), jadi fungsi dan database berdekatan. Bila suatu hari proyek Neon dipindah ke `ap-southeast-2` (Sydney), ganti menjadi `syd1`. Paket Hobby hanya boleh memilih satu region.
- **Cron**: `0 19 * * *` (02:00 WIB) memanggil `/api/v1/internal/cron/cleanup`. Vercel mengirim `CRON_SECRET` sebagai Bearer token; isi variabel `CRON_SECRET` di Vercel untuk environment Production (daftar lengkap variabel ada di `README.md` bagian 3, dan langkah deploy ada di bagian 9).
- **Environment**: Production memakai branch Neon `main`; Preview dan Development memakai `dev`.

## Yang tidak dilakukan saat menulis workflow ini

Workflow hanya ditulis dan diperiksa secara lokal (sintaks YAML dan tes invarian di `tests/ci/`). Tidak ada panggilan ke GitHub, Vercel, atau database produksi, dan `migrate deploy` tidak pernah dijalankan. Run pertama di GitHub baru akan terjadi setelah Anda membuat secret dan melakukan push.

Catatan pengukuran: kecepatan Neon berubah dari hari ke hari (run penuh sebelumnya pernah hanya 429 detik untuk suite yang lebih kecil), jadi selisih 972 ke 342 detik bukan hanya akibat reset yang lebih cepat. Penghematan yang bisa dihitung langsung dari reset adalah sekitar 0,43 detik per tes x 416 tes, kira-kira 3 menit pada latensi 31 ms.

## Hardening berikutnya

- **Pin Actions ke SHA commit** (atau aktifkan Dependabot untuk GitHub Actions). Saat ini `actions/checkout` dan `actions/setup-node` dipin ke tag versi yang persis, tetapi sebuah tag dapat dipindahkan oleh pemiliknya; SHA tidak bisa. Tidak menahan go-live.
- Secret produksi berupa repository secret (bagian "Kenapa manual"): jangan menambah kolaborator dengan akses tulis tanpa memikirkan hal itu.
