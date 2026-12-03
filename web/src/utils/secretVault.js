// Secret TOTP hanya disimpan lokal dalam ciphertext; kunci berasal dari passphrase.
const STORAGE_KEY = 'otp-satriya-vault-v1'
const ITERATIONS = 310_000
const encoder = new TextEncoder()

function toBase64(bytes) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function fromBase64(value) {
  return Uint8Array.from(atob(value), (char) => char.charCodeAt(0))
}

async function deriveKey(passphrase, salt) {
  const material = await crypto.subtle.importKey(
    'raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey'],
  )
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export function vaultExists() {
  return Boolean(localStorage.getItem(STORAGE_KEY))
}

export async function saveVault(secrets, passphrase) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(passphrase, salt)
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv }, key, encoder.encode(JSON.stringify(secrets)),
  )
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    version: 1,
    salt: toBase64(salt),
    iv: toBase64(iv),
    data: toBase64(new Uint8Array(encrypted)),
  }))
}

export async function unlockVault(passphrase) {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
  if (!saved || saved.version !== 1) throw new Error('Penyimpanan lokal belum disiapkan.')
  try {
    const key = await deriveKey(passphrase, fromBase64(saved.salt))
    const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromBase64(saved.iv) }, key, fromBase64(saved.data),
    )
    const secrets = JSON.parse(new TextDecoder().decode(plaintext))
    if (!secrets || typeof secrets !== 'object' || Array.isArray(secrets)) throw new Error()
    return secrets
  } catch {
    throw new Error('Passphrase salah atau data lokal rusak.')
  }
}

export function deleteVault() {
  localStorage.removeItem(STORAGE_KEY)
}
