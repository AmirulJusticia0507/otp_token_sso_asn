// Login ditangani server agar CLIENT_SECRET tidak pernah masuk ke bundle browser.
export async function requestUserToken({ username, password, totp }) {
  const response = await fetch('/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    body: JSON.stringify({ username, password, totp }),
    signal: AbortSignal.timeout(30000),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data?.access_token) {
    throw new Error(data?.error || 'Login Keycloak gagal.')
  }
  return data.access_token
}
