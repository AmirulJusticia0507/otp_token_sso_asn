# Server OTP

Set `DATABASE_URL` di Vercel Project Settings → Environment Variables. Jangan
gunakan `VITE_` prefix; variabel itu hanya untuk serverless function.

Buat tabel melalui Neon SQL Editor:

```sql
CREATE TABLE IF NOT EXISTS otp_secrets (
  account text PRIMARY KEY,
  secret text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  CONSTRAINT otp_secrets_account_allowed CHECK (
    account IN (
      'test-gov', 'kepala.opd', 'staff.opd', 'diskominfo.aptika',
      'diskominfo.sandi', 'bapperida.brids'
    )
  )
);
```

Isi `account` dan secret TOTP baru lewat Neon SQL Editor atau koneksi aman lokal.
Jangan commit secret atau memasukkannya ke chat. Pastikan Vercel Deployment
Protection aktif untuk production; endpoint ini mengembalikan OTP yang valid.

## Login dan bearer token

`POST /api/token` menerima akun terpilih, password, dan OTP dari memori halaman,
lalu meminta access token ke Keycloak. Token dikembalikan hanya setelah pengguna
menekan tombol login dan tidak disimpan oleh aplikasi. Jika client Keycloak
confidential, set `CLIENT_SECRET` sebagai environment variable server Vercel
(tanpa prefix `VITE_`). `KEYCLOAK_CLIENT_ID` dan `KEYCLOAK_REALM_URL` boleh diatur
di Vercel; default mengikuti konfigurasi halaman login.

Access token adalah bearer credential: siapa pun yang memilikinya dapat
menggunakannya sampai kedaluwarsa. Salin hanya ke tujuan yang dipercaya.
