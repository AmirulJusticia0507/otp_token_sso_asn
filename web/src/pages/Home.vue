<script setup>
// Secret TOTP berada di server; browser hanya menerima kode OTP saat diminta.
import { computed, onUnmounted, ref } from 'vue'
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
let timer = null

const filteredAccounts = computed(() => {
  const query = accountSearch.value.trim().toLowerCase()
  return query ? accounts.filter((item) => item.label.toLowerCase().includes(query)) : accounts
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

async function generate() {
  formError.value = ''
  stop()
  code.value = ''
  try {
    const response = await fetch('/api/otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({ account: account.value }),
    })
    const result = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(result.error || 'OTP gagal dibuat.')
    if (!/^[0-9]{6}$/.test(result.code) || !Number.isInteger(result.remaining)) {
      throw new Error('Respons server OTP tidak valid.')
    }
    code.value = result.code
    left.value = result.remaining
    timer = setInterval(() => {
      if (left.value <= 1) {
        stop()
        code.value = ''
        left.value = 0
        return
      }
      left.value -= 1
    }, 1000)
  } catch (err) {
    formError.value = err.message
  }
}

function clearCode() {
  stop()
  code.value = ''
  left.value = 0
  formError.value = ''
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
          Pilih akun lalu generate token TOTP dari server.
        </p>
      </div>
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

  </div>
</template>
