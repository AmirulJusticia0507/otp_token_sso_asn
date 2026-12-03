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

## Login dan sesi Peladen

`POST /api/token` menerima akun, password, dan OTP, lalu meminta access token
Keycloak di server. Frontend langsung mengirim token itu ke `/auth/exchange`.
Backend memasang cookie sesi HttpOnly; token Keycloak tidak disimpan atau
ditampilkan.

Jika client Keycloak confidential, set `CLIENT_SECRET` sebagai environment
variable server Vercel (tanpa prefix `VITE_`). `KEYCLOAK_CLIENT_ID` dan
`KEYCLOAK_REALM_URL` boleh diatur di Vercel; default-nya `diy-gov` dan realm
`satriya`.

Untuk memakai cookie exchange dari PWA Vercel, backend harus mengizinkan origin
Vercel yang tepat di CORS (`Access-Control-Allow-Origin` eksplisit dan
`Access-Control-Allow-Credentials: true`) serta mengirim cookie dengan
`SameSite=None; Secure`. Atur `VITE_BACKEND_URL` ke URL API Peladen. Cookie
HttpOnly tidak dapat dibaca JavaScript; browser mengirimkannya otomatis.
