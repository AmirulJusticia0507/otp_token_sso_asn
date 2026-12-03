const ACCOUNTS = new Set([
  'test-gov',
  'kepala.opd',
  'staff.opd',
  'diskominfo.aptika',
  'diskominfo.sandi',
  'bapperida.brids',
])

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store, max-age=0')
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST')
    return response.status(405).json({ error: 'Method tidak diizinkan.' })
  }

  const { account, username: suppliedUsername, password, totp } = request.body ?? {}
  const username = account ?? suppliedUsername
  if (typeof username !== 'string' || !username.trim() || username.length > 128
    || /[\u0000-\u001f\u007f]/.test(username)
    || (account !== undefined && !ACCOUNTS.has(account))
    || typeof password !== 'string' || !password
    || typeof totp !== 'string' || !/^[0-9]{6}$/.test(totp)) {
    return response.status(400).json({ error: 'Akun, password, atau kode OTP tidak valid.' })
  }

  const realm = (process.env.KEYCLOAK_REALM_URL
    || 'https://sso.jogjaprov.go.id/realms/satriya').replace(/\/$/, '')
  const clientId = process.env.KEYCLOAK_CLIENT_ID || 'diy-gov'
  const form = new URLSearchParams({
    username: username.trim(),
    password,
    client_id: clientId,
    grant_type: 'password',
    totp,
    scope: 'openid',
  })
  if (process.env.CLIENT_SECRET) form.set('client_secret', process.env.CLIENT_SECRET)

  try {
    const upstream = await fetch(`${realm}/protocol/openid-connect/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=utf-8' },
      body: form,
      signal: AbortSignal.timeout(30_000),
    })
    const data = await upstream.json().catch(() => null)
    if (!upstream.ok || !data?.access_token) {
      return response.status(401).json({ error: 'Login gagal. Periksa password dan OTP.' })
    }
    return response.status(200).json({ access_token: data.access_token, token_type: data.token_type || 'Bearer' })
  } catch {
    return response.status(502).json({ error: 'Layanan SSO tidak dapat dihubungi.' })
  }
}
