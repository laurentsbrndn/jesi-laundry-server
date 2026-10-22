# CI/CD: GitHub Actions, secret, dan deploy

Dokumen ini untuk pemilik proyek. Isinya: apa yang dijalankan otomatis, daftar secret GitHub yang **harus** dibuat (nama persis), langkah membuatnya, dan cara menjalankan migrasi produksi. Workflow-nya ada di `.github/workflows/ci.yml`.

## Ringkasan

| Kejadian                                                                                   | Yang terjadi                                                                                                            |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Push ke `main` atau pull request ke `main`                                                 | Job `verify`: `npm ci`, lint, typecheck, `docs:openapi:check`, `npm test` (branch Neon `test`)                          |
| Anda menjalankan workflow CI **secara manual** dengan kotak `migrate_production` dicentang | Job `verify` jalan dulu; kalau hijau, job `migrate-production` menjalankan `prisma migrate deploy` ke database produksi |
| Push ke `main`                                                                             | Vercel membangun dan men-deploy sendiri. **Vercel tidak pernah menjalankan migrasi.**                                   |

Migrasi produksi sengaja **tidak otomatis** (alasannya di bagian "Kenapa manual").

## Daftar secret dan variabel GitHub

Semua dibuat di: repositori GitHub, **Settings → Secrets and variables → Actions**.

### Repository secrets (tab "Secrets")

| Nama persis                        | Dipakai oleh                                         | Isi                                                                     | Sumber                                                                                                                                            |
| ---------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TEST_DATABASE_URL`                | job `verify` (langkah pengecekan dan langkah `Test`) | Connection string Postgres branch Neon **`test`**                       | Nilai yang sama dengan `TEST_DATABASE_URL` di file `.env` lokal Anda. Neon Console, proyek Anda, **Branches**, branch `test`, tombol **Connect**. |
| `PRODUCTION_DATABASE_URL_UNPOOLED` | job `migrate-production` (dua langkah Prisma)        | Connection string **langsung (tanpa `-pooler`)** branch Neon **`main`** | Neon Console, **Branches**, branch `main`, **Connect**, **matikan** centang "Connection pooling", salin string-nya.                               |

### Variabel (tab "Variables")

**Tidak ada.** Semua nilai lain yang dibutuhkan test di CI (`NODE_ENV`, `CORS_ORIGINS`, `IP_HASH_SALT` untuk test, `TURNSTILE_ENABLED=false`, kosongnya kunci Resend, dan seterusnya) sudah ditetapkan di `vitest.config.ts`, jadi **CI tidak butuh file `.env`**. Test tidak memanggil Cloudinary, Resend, atau Turnstile yang asli.

### Yang TIDAK boleh dilakukan

- Jangan membuat secret bernama `DATABASE_URL` atau `DATABASE_URL_UNPOOLED` di GitHub untuk job test. Test menolak berjalan bila `TEST_DATABASE_URL` menunjuk database yang sama dengan `DATABASE_URL`.
- Jangan mengisi `TEST_DATABASE_URL` dengan URL branch `main` atau `dev`: seluruh isi database itu **dihapus** sebelum setiap test.
- Jangan menaruh nilai-nilai ini di repositori, di issue, atau di log.

## Langkah pembuatan (pertama kali)

1. **Pastikan repositori GitHub sudah berisi kode ini** (Anda yang melakukan push; saya tidak melakukannya).
2. **Ambil URL branch `test`**: buka file `.env` lokal Anda sendiri dan salin nilai `TEST_DATABASE_URL` (jangan ditempel ke chat). Alternatifnya ambil dari Neon Console seperti di tabel.
3. **Ambil URL langsung branch `main`**: Neon Console, branch `main`, **Connect**, matikan "Connection pooling", pilih role dan database, salin. Bentuknya `postgresql://role:password@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require` (host **tanpa** `-pooler`).
4. **Buat secret pertama**: GitHub, repositori, **Settings → Secrets and variables → Actions → New repository secret**. Name: `TEST_DATABASE_URL`. Secret: tempel nilainya. **Add secret**.
5. **Buat secret kedua** dengan cara yang sama: Name `PRODUCTION_DATABASE_URL_UNPOOLED`.
6. **Periksa izin Actions**: **Settings → Actions → General**. "Actions permissions" harus mengizinkan Actions berjalan. Pada "Workflow permissions" pilih **Read repository contents and packages permissions** (workflow sudah meminta `contents: read` sendiri).
7. **Jalankan CI pertama**: push ke `main` (atau buka pull request). Buka tab **Actions** dan lihat job `verify`. Bila gagal di langkah "Check that the test database secret is set", secret `TEST_DATABASE_URL` belum dibuat atau namanya salah.

## Menjalankan migrasi produksi (manual)

Lakukan ini **setelah** perubahan skema ter-commit di `main` dan CI-nya hijau, dan **sebelum** (atau bersamaan dengan) deploy kode yang membutuhkannya (lihat "Urutan migrasi dan deploy").

1. GitHub, tab **Actions**, pilih workflow **CI** di kolom kiri, tombol **Run workflow**.
2. **Use workflow from**: pilih branch `main` (workflow menolak branch lain).
3. Centang `migrate_production`.
4. Pada `confirm` ketik persis `migrate-production`.
5. **Run workflow**. Job `verify` jalan dulu (sekitar 7 menit). Bila hijau, job `migrate-production` mulai: ia menampilkan status migrasi, lalu menjalankan `prisma migrate deploy`.
6. Baca log "Show the migration status of production" untuk melihat migrasi mana yang tertunda, dan log berikutnya untuk hasilnya.

Bila salah satu syarat tidak terpenuhi (kotak tidak dicentang, teks konfirmasi salah, branch bukan `main`), job migrasi dilewati (muncul abu-abu "skipped") dan database produksi tidak disentuh.

## Kenapa manual, dan cara beralih ke persetujuan GitHub

Rancangan awal: setiap push ke `main` menjalankan `migrate deploy`, di GitHub Environment `production` dengan **Required reviewers** supaya menunggu persetujuan Anda. Menurut dokumentasi GitHub (diperiksa 2026-10-22), di paket **Free, Pro, dan Team** _required reviewers_ dan _environment secrets_ hanya tersedia untuk **repositori publik**; repositori **privat** butuh paket yang lebih tinggi. Karena repositori ini (kemungkinan privat, akun gratis) tidak bisa memakainya, tombol persetujuan itu diganti dengan tiga pengaman yang tersedia di semua paket:

1. migrasi hanya jalan saat Anda **menekan tombol sendiri** (`workflow_dispatch`), tidak pernah otomatis;
2. Anda harus **mengetik kata konfirmasi** dan memilih branch `main`;
3. migrasi hanya jalan **setelah job `verify` hijau pada commit yang sama**, dalam satu run.

Konsekuensinya: secret produksi disimpan sebagai _repository secret_, jadi siapa pun yang punya akses tulis ke repositori bisa membuat workflow yang membacanya. Itu aman selama hanya Anda yang punya akses tulis; jangan menambahkan kolaborator tanpa memikirkan hal ini.

**Beralih ke persetujuan GitHub** (bila repositori dijadikan publik atau akun ditingkatkan): buka **Settings → Environments → New environment**, namai `production`. Bila opsi **Required reviewers** muncul, centang dan tambahkan akun Anda. Pindahkan secret `PRODUCTION_DATABASE_URL_UNPOOLED` ke environment itu (**Environment secrets**) dan hapus yang di tingkat repositori. Lalu di `.github/workflows/ci.yml`, pada job `migrate-production`, tambahkan satu baris `environment: production` (ada komentar penandanya). Setelah itu job menunggu persetujuan Anda sebelum bisa membaca secret.

## Antrean test (satu branch Neon untuk semua)

Semua test integrasi memakai satu branch Neon `test` dan menghapus datanya sebelum tiap test, jadi dua run tidak boleh berjalan bersamaan. Job `verify` memakai `concurrency` dengan grup `neon-test-branch` dan `queue: max`: run berikutnya **mengantre** (sampai 100) dan tidak membatalkan run yang sedang berjalan. Jangan menjalankan `npm test` dari laptop Anda saat CI sedang berjalan, karena memakai branch yang sama.

## Urutan migrasi dan deploy

Vercel men-deploy kode begitu `main` berubah, sedangkan migrasi manual. Karena itu perubahan skema harus _kompatibel ke belakang_ (expand lalu contract):

- **Menambah** kolom atau tabel: jalankan migrasi **dulu**, baru deploy kode yang memakainya. Kode lama tetap jalan karena kolom baru tidak dipakainya.
- **Menghapus atau mengganti nama** kolom: deploy kode yang tidak lagi memakainya **dulu**, baru jalankan migrasi penghapusan di rilis berikutnya.
- Jangan pernah mengubah migrasi yang sudah diterapkan; buat migrasi baru.

## Konfigurasi Vercel

- **Region fungsi**: `vercel.json` berisi `"regions": ["sin1"]` (Singapura). Branch Neon berada di `ap-southeast-1` (Singapura), jadi fungsi dan database berdekatan. Bila suatu hari proyek Neon dipindah ke `ap-southeast-2` (Sydney), ganti menjadi `syd1`. Paket Hobby hanya boleh memilih satu region.
- **Cron**: `0 19 * * *` (02:00 WIB) memanggil `/api/v1/internal/cron/cleanup`. Vercel mengirim `CRON_SECRET` sebagai Bearer token; isi variabel `CRON_SECRET` di Vercel untuk environment Production (daftar lengkap variabel Vercel ada di README, sub-fase 8.5).
- **Environment**: Production memakai branch Neon `main`; Preview dan Development memakai `dev`.

## Yang tidak dilakukan saat menulis workflow ini

Workflow hanya ditulis dan diperiksa secara lokal (sintaks YAML dan tes invarian di `tests/ci/workflow.test.ts`). Tidak ada panggilan ke GitHub, Vercel, atau database produksi, dan `migrate deploy` tidak pernah dijalankan. Run pertama di GitHub baru akan terjadi setelah Anda membuat secret dan melakukan push.
