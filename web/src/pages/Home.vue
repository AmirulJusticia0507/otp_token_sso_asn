<script setup>
// Secret TOTP dienkripsi lokal; form pengaturannya tersembunyi di panel tertutup.
import { computed, onUnmounted, reactive, ref } from 'vue'
import { totpNow } from '../utils/totp.js'
import { deleteVault, saveVault, unlockVault, vaultExists } from '../utils/secretVault.js'
import { useToast } from '../composables/useToast.js'
import BaseInput from '../components/BaseInput.vue'

const { push } = useToast()
const accounts = [
  'test-gov',
  'kepala.opd',
  'staff.opd',
  'diskominfo.aptika',
  'diskominfo.sandi',
  'bapperida.brids',
].map((value) => ({ value, label: value }))

const account = ref(accounts[0].value)
const accountSearch = ref('')
const code = ref('')
const left = ref(0)
const formError = ref('')
const vaultError = ref('')
const hasVault = ref(vaultExists())
const unlockedSecrets = ref(null)
const passphrase = ref('')
const confirmPassphrase = ref('')
const settingsPanel = ref(null)
const setupSecrets = reactive(Object.fromEntries(accounts.map(({ value }) => [value, ''])))
let timer = null

const filteredAccounts = computed(() => {
  const query = accountSearch.value.trim().toLowerCase()
  return query ? accounts.filter((item) => item.label.toLowerCase().includes(query)) : accounts
})

const vaultBadge = computed(() => {
  if (!hasVault.value) {
    return {
      label: 'Vault belum diatur',
      cls: 'border-[#dfe2e7] bg-[#f7f8fa] text-[#5b6270]',
      dot: 'bg-[#8b919c]',
    }
  }
  if (!unlockedSecrets.value) {
    return {
      label: 'Vault terkunci',
      cls: 'border-[#f3dfb0] bg-[#fef9ec] text-[#9a6b0d]',
      dot: 'bg-[#d69a1c]',
    }
  }
  return {
    label: 'Vault terbuka',
    cls: 'border-[#b9dcc8] bg-[#f2faf5] text-[#2b7a4f]',
    dot: 'bg-[#2f9e62]',
  }
})

const displayCode = computed(() => {
  if (!code.value) return ''
  return `${code.value.slice(0, 3)} ${code.value.slice(3)}`
})

const barColor = computed(() => {
  if (left.value <= 5) return 'bg-[#c93b3b]'
  if (left.value <= 10) return 'bg-[#d69a1c]'
  return 'bg-[#3b7be8]'
})

function stop() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function selectAccount(value) {
  account.value = value
  accountSearch.value = value
  stop()
  code.value = ''
  left.value = 0
  formError.value = ''
}

function matchAccount() {
  const match = accounts.find((item) => item.label.toLowerCase() === accountSearch.value.trim().toLowerCase())
  if (match) selectAccount(match.value)
}

function tick() {
  try {
    const secret = unlockedSecrets.value?.[account.value]
    if (!secret) throw new Error('Secret akun tidak tersedia.')
    const result = totpNow(secret)
    code.value = result.code
    left.value = result.left
  } catch {
    stop()
    code.value = ''
    left.value = 0
  }
}

function generate() {
  formError.value = ''
  stop()
  code.value = ''
  if (!unlockedSecrets.value) {
    formError.value = 'Buka pengaturan akun untuk membuka penyimpanan OTP lokal.'
    return
  }
  if (!unlockedSecrets.value[account.value]) {
    formError.value = 'Secret untuk akun ini belum disiapkan di perangkat ini.'
    return
  }
  tick()
  timer = setInterval(tick, 1000)
}

function clearCode() {
  stop()
  code.value = ''
  left.value = 0
  formError.value = ''
}

function validateSecrets(secrets) {
  for (const { value, label } of accounts) {
    if (!secrets[value]?.trim()) throw new Error(`Secret TOTP akun ${label} belum diisi.`)
    try {
      totpNow(secrets[value].trim())
    } catch {
      throw new Error(`Secret TOTP akun ${label} tidak valid.`)
    }
  }
}

async function createVault() {
  vaultError.value = ''
  try {
    if (passphrase.value.length < 10) throw new Error('Buat passphrase minimal 10 karakter.')
    if (passphrase.value !== confirmPassphrase.value) throw new Error('Konfirmasi passphrase tidak cocok.')
    const secrets = Object.fromEntries(accounts.map(({ value }) => [value, setupSecrets[value].trim()]))
    validateSecrets(secrets)
    await saveVault(secrets, passphrase.value)
    hasVault.value = true
    unlockedSecrets.value = secrets
    confirmPassphrase.value = ''
    Object.keys(setupSecrets).forEach((key) => { setupSecrets[key] = '' })
    settingsPanel.value.open = false
    push('Penyimpanan OTP terenkripsi tersimpan di browser ini.', 'ok')
  } catch (err) {
    vaultError.value = err.message
  }
}

async function unlock() {
  vaultError.value = ''
  try {
    unlockedSecrets.value = await unlockVault(passphrase.value)
    validateSecrets(unlockedSecrets.value)
    push('Penyimpanan OTP terbuka sampai tab ditutup atau dikunci.', 'ok')
  } catch (err) {
    unlockedSecrets.value = null
    vaultError.value = err.message
  }
}

async function updateVault() {
  vaultError.value = ''
  try {
    const updated = { ...unlockedSecrets.value }
    for (const { value } of accounts) {
      if (setupSecrets[value].trim()) updated[value] = setupSecrets[value].trim()
    }
    validateSecrets(updated)
    await saveVault(updated, passphrase.value)
    unlockedSecrets.value = updated
    Object.keys(setupSecrets).forEach((key) => { setupSecrets[key] = '' })
    settingsPanel.value.open = false
    push('Penyimpanan OTP lokal diperbarui.', 'ok')
  } catch (err) {
    vaultError.value = err.message
  }
}

function lockVault() {
  stop()
  unlockedSecrets.value = null
  passphrase.value = ''
  code.value = ''
  left.value = 0
  push('Penyimpanan OTP dikunci.', 'ok')
}

function removeVault() {
  if (!window.confirm('Hapus semua secret OTP terenkripsi dari browser ini?')) return
  deleteVault()
  lockVault()
  hasVault.value = false
  Object.keys(setupSecrets).forEach((key) => { setupSecrets[key] = '' })
}

async function copy() {
  try {
    await navigator.clipboard.writeText(code.value)
    push('Kode tersalin.', 'ok')
  } catch {
    push('Gagal menyalin otomatis — salin manual dari layar.', 'error')
  }
}

onUnmounted(() => {
  stop()
  unlockedSecrets.value = null
  passphrase.value = ''
})
</script>

<template>
  <div class="space-y-5">
    <!-- Header Konsol -->
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#2563c9]">
          Authenticator Console
        </p>
        <h1 class="mt-0.5 text-xl font-bold tracking-tight text-[#1b1e24]">Generate Kode OTP</h1>
        <p class="mt-1 text-[13px] text-[#5b6270]">
          Pilih akun lalu generate token TOTP. Secret hanya disimpan terenkripsi lokal di browser ini.
        </p>
      </div>
      <span :class="['inline-flex items-center gap-2 rounded-md border px-2.5 py-1 text-xs font-medium', vaultBadge.cls]">
        <span :class="['h-2 w-2 rounded-full', vaultBadge.dot]" />
        {{ vaultBadge.label }}
      </span>
    </div>

    <!-- Grid Utama: Pilihan Akun (kiri) + Layar Token Digital (kanan) -->
    <div class="grid gap-5 lg:grid-cols-12">
      <!-- Panel Kiri: Pilih Akun -->
      <section class="rounded-xl border border-[#dfe2e7] bg-white p-5 shadow-[0_2px_10px_rgba(22,25,31,0.03)] lg:col-span-7">
        <div class="space-y-4">
          <BaseInput
            v-model="accountSearch"
            label="Cari akun"
            list="otp-account-options"
            placeholder="Ketik nama akun (mis. diskominfo)…"
            autocomplete="off"
            @change="matchAccount"
          />
          <datalist id="otp-account-options">
            <option v-for="item in accounts" :key="item.value" :value="item.label" />
          </datalist>

          <div>
            <div class="mb-2 flex items-center justify-between">
              <span class="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5b6270]">
                Pilih akun ({{ filteredAccounts.length }})
              </span>
              <span class="font-mono text-[11px] text-[#7b818c]">{{ account }}</span>
            </div>

            <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                v-for="item in filteredAccounts"
                :key="item.value"
                type="button"
                @click="selectAccount(item.value)"
                :aria-pressed="account === item.value"
                class="group flex items-center justify-between rounded-lg border px-3.5 py-3 text-left transition"
                :class="
                  account === item.value
                    ? 'border-[#2563c9] bg-[#eaf1fd]/75 ring-2 ring-[#d3e1f8]'
                    : 'border-[#dfe2e7] bg-white hover:border-[#9dbcef] hover:bg-[#f7f8fa]'
                "
              >
                <div class="min-w-0">
                  <span
                    class="block truncate font-mono text-[13px] font-semibold"
                    :class="account === item.value ? 'text-[#1a4a99]' : 'text-[#1b1e24]'"
                  >
                    {{ item.label }}
                  </span>
                  <span
                    class="mt-0.5 block text-[11px]"
                    :class="account === item.value ? 'text-[#2563c9]' : 'text-[#7b818c]'"
                  >
                    {{ account === item.value ? 'Akun aktif dipilih' : 'Klik untuk memilih' }}
                  </span>
                </div>
                <span
                  class="ml-2 h-2.5 w-2.5 shrink-0 rounded-full transition"
                  :class="account === item.value ? 'bg-[#2563c9] shadow-[0_0_8px_rgba(37,99,201,0.55)]' : 'bg-[#dfe2e7] group-hover:bg-[#9dbcef]'"
                />
              </button>

              <p
                v-if="!filteredAccounts.length"
                class="col-span-full rounded-lg border border-dashed border-[#dfe2e7] bg-[#f7f8fa] p-4 text-center text-[13px] text-[#5b6270]"
              >
                Akun tidak ditemukan.
              </p>
            </div>
          </div>

          <div
            v-if="formError"
            class="rounded-md border border-[#efc4c4] bg-[#fff7f7] px-3 py-2 text-xs font-medium text-[#b42f2f]"
          >
            {{ formError }}
          </div>

          <div class="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              @click="generate"
              class="flex-1 rounded-md bg-[#2563c9] px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#1f55ad] focus:outline-none focus:ring-3 focus:ring-[#eaf1fd]"
            >
              Generate Token
            </button>
            <button
              v-if="code"
              type="button"
              @click="clearCode"
              class="rounded-md border border-[#dfe2e7] bg-white px-4 py-2.5 text-[13px] font-medium text-[#3a404a] transition hover:bg-[#f7f8fa]"
            >
              Bersihkan
            </button>
          </div>
        </div>
      </section>

      <!-- Panel Kanan: Layar Token Digital Futuristik -->
      <section class="peladen-dark-surface flex flex-col justify-between rounded-xl border border-white/10 p-5 text-white shadow-[0_16px_40px_rgba(22,25,31,0.16)] lg:col-span-5">
        <div class="flex items-center justify-between border-b border-white/10 pb-3">
          <span class="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#9dbcef]">
            TOTP · RFC 6238
          </span>
          <span class="inline-flex items-center gap-1.5 font-mono text-[11px]" :class="code ? 'text-[#b9dcc8]' : 'text-[#8b919c]'">
            <span
              class="h-2 w-2 rounded-full"
              :class="code ? (left <= 5 ? 'bg-[#c93b3b] animate-pulse' : 'bg-[#2f9e62] shadow-[0_0_8px_#2f9e62]') : 'bg-[#5b6270]'"
            />
            {{ code ? 'AKTIF' : 'SIAGA' }}
          </span>
        </div>

        <div v-if="code" class="my-6 text-center">
          <p class="inline-block rounded border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-xs text-[#b7bdc8]">
            {{ account }}
          </p>
          <p class="mt-4 font-mono text-4xl font-bold tracking-[0.18em] text-white drop-shadow-[0_0_18px_rgba(59,123,232,0.45)] sm:text-[42px]">
            {{ displayCode }}
          </p>

          <div class="mt-5">
            <div class="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                class="h-full rounded-full transition-all duration-1000"
                :class="barColor"
                :style="{ width: `${(left / 30) * 100}%` }"
              />
            </div>
            <div class="mt-2 flex items-center justify-between font-mono text-[11px] text-[#b7bdc8]">
              <span>Sisa waktu</span>
              <span :class="left <= 5 ? 'font-semibold text-[#efc4c4]' : 'text-white'">{{ left }} detik</span>
            </div>
          </div>
        </div>

        <div v-else class="my-8 flex flex-col items-center justify-center text-center">
          <div class="flex h-12 w-12 items-center justify-center rounded-xl border border-[#3b7be8]/30 bg-[#3b7be8]/10 text-[#9dbcef]">
            <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <rect x="4" y="11" width="16" height="9" rx="2" />
              <path stroke-linecap="round" d="M8 11V7a4 4 0 118 0v4" />
            </svg>
          </div>
          <p class="mt-3 font-mono text-xl font-semibold tracking-[0.2em] text-white/35">••• •••</p>
          <p class="mt-2 max-w-[240px] text-xs leading-relaxed text-[#8b919c]">
            Pilih akun <span class="font-mono text-[#b7bdc8]">{{ account }}</span> lalu tekan <strong class="text-white">Generate Token</strong>.
          </p>
        </div>

        <div class="border-t border-white/10 pt-3">
          <button
            v-if="code"
            type="button"
            @click="copy"
            class="w-full rounded-md bg-[#3b7be8] px-4 py-2 text-[13px] font-semibold text-white shadow-[0_0_20px_rgba(59,123,232,0.35)] transition hover:bg-[#2563c9]"
          >
            Salin Kode OTP
          </button>
          <p v-else class="text-center font-mono text-[11px] text-[#7b818c]">
            30s interval · HMAC-SHA1
          </p>
        </div>
      </section>
    </div>

    <!-- Panel Pengaturan Rahasia Akun -->
    <details ref="settingsPanel" class="rounded-xl border border-[#dfe2e7] bg-white shadow-[0_2px_10px_rgba(22,25,31,0.03)]">
      <summary class="flex cursor-pointer list-none items-center justify-between px-5 py-3.5 text-[13px] font-semibold text-[#1b1e24] transition hover:bg-[#f7f8fa]">
        <span class="flex items-center gap-2">
          <span class="h-2 w-2 rounded-full" :class="vaultBadge.dot" />
          Pengaturan rahasia akun (Vault Lokal)
        </span>
        <span class="font-mono text-[11px] font-medium text-[#2563c9]">Buka / Tutup</span>
      </summary>

      <div class="space-y-4 border-t border-[#e8eaee] px-5 py-4">
        <p class="text-xs leading-relaxed text-[#5b6270]">
          Secret tidak dikirim ke server. Buat passphrase untuk mengenkripsi penyimpanan pada browser ini.
          Jika lupa passphrase, penyimpanan harus dihapus dan diisi ulang.
        </p>

        <template v-if="!hasVault">
          <div class="grid gap-3 sm:grid-cols-2">
            <BaseInput v-model="passphrase" label="Passphrase baru (minimal 10 karakter)" type="password" autocomplete="new-password" />
            <BaseInput v-model="confirmPassphrase" label="Ulangi passphrase" type="password" autocomplete="new-password" />
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <BaseInput
              v-for="item in accounts"
              :key="item.value"
              v-model="setupSecrets[item.value]"
              :label="`Secret TOTP — ${item.label}`"
              type="password"
              placeholder="Secret Base32 / otpauth URL"
              autocomplete="off"
            />
          </div>
          <button
            type="button"
            @click="createVault"
            class="w-full rounded-md bg-[#2563c9] px-4 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#1f55ad]"
          >
            Simpan terenkripsi di browser ini
          </button>
        </template>

        <template v-else-if="!unlockedSecrets">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div class="flex-1">
              <BaseInput v-model="passphrase" label="Passphrase penyimpanan" type="password" autocomplete="current-password" />
            </div>
            <button
              type="button"
              @click="unlock"
              class="rounded-md bg-[#2563c9] px-5 py-2 text-[13px] font-semibold text-white transition hover:bg-[#1f55ad]"
            >
              Buka penyimpanan
            </button>
          </div>
        </template>

        <template v-else>
          <div class="rounded-md border border-[#b9dcc8] bg-[#f2faf5] px-3 py-2 text-xs font-medium text-[#2b7a4f]">
            Terbuka sementara di memori tab ini.
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <BaseInput
              v-for="item in accounts"
              :key="item.value"
              v-model="setupSecrets[item.value]"
              :label="`Ganti secret — ${item.label}`"
              type="password"
              placeholder="Kosongkan jika tidak diganti"
              autocomplete="off"
            />
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              @click="updateVault"
              class="rounded-md bg-[#2563c9] px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-[#1f55ad]"
            >
              Simpan perubahan
            </button>
            <button
              type="button"
              @click="lockVault"
              class="rounded-md border border-[#dfe2e7] bg-white px-4 py-2 text-[13px] font-medium text-[#3a404a] transition hover:bg-[#f7f8fa]"
            >
              Kunci
            </button>
            <button
              type="button"
              @click="removeVault"
              class="rounded-md border border-[#efc4c4] bg-[#fff7f7] px-4 py-2 text-[13px] font-semibold text-[#b42f2f] transition hover:bg-[#feecec]"
            >
              Hapus penyimpanan
            </button>
          </div>
        </template>

        <div
          v-if="vaultError"
          class="rounded-md border border-[#efc4c4] bg-[#fff7f7] px-3 py-2 text-xs font-medium text-[#b42f2f]"
        >
          {{ vaultError }}
        </div>
      </div>
    </details>
  </div>
</template>
