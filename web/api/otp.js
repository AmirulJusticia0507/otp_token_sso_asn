import { neon } from '@neondatabase/serverless'
import { createHmac } from 'node:crypto'

const ACCOUNTS = new Set([
  'test-gov',
  'kepala.opd',
  'staff.opd',
  'diskominfo.aptika',
  'diskominfo.sandi',
  'bapperida.brids',
])

export function makeTotp(secret, now = Date.now()) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  const clean = String(secret).toUpperCase().replace(/[=\s-]/g, '')
  let bits = 0
  let value = 0
  const key = []
  for (const char of clean) {
    const index = alphabet.indexOf(char)
    if (index < 0) throw new Error('invalid secret')
    value = (value << 5) | index
    bits += 5
    if (bits >= 8) {
      key.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  if (!key.length) throw new Error('invalid secret')

  const counter = Math.floor(now / 30_000)
  const message = Buffer.alloc(8)
  message.writeBigUInt64BE(BigInt(counter))
  const digest = createHmac('sha1', Buffer.from(key)).update(message).digest()
  const offset = digest[digest.length - 1] & 0x0f
  const binary = digest.readUInt32BE(offset) & 0x7fffffff
  return {
    code: String(binary % 1_000_000).padStart(6, '0'),
    remaining: 30 - (Math.floor(now / 1000) % 30),
  }
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store, max-age=0')
  response.setHeader('Vary', 'Origin')
  if (!['GET', 'POST'].includes(request.method)) {
    response.setHeader('Allow', 'GET, POST')
    return response.status(405).json({ error: 'Method tidak diizinkan.' })
  }

  const account = request.method === 'GET' ? request.query?.account : request.body?.account
  if (typeof account !== 'string' || !ACCOUNTS.has(account)) {
    return response.status(400).json({ error: 'Akun tidak valid.' })
  }
  if (!process.env.DATABASE_URL) {
    return response.status(503).json({ error: 'Penyimpanan OTP server belum dikonfigurasi.' })
  }

  try {
    const sql = neon(process.env.DATABASE_URL)
    const rows = await sql`
      SELECT secret FROM otp_secrets
      WHERE account = ${account} AND enabled = true
      LIMIT 1
    `
    if (request.method === 'GET') {
      return response.status(200).json({ configured: rows.length > 0, mask: rows.length ? '••••••••' : '' })
    }
    if (!rows.length) return response.status(404).json({ error: 'Secret akun belum disiapkan.' })
    return response.status(200).json(makeTotp(rows[0].secret))
  } catch {
    return response.status(500).json({ error: 'OTP gagal dibuat.' })
  }
}
