<script setup>
// T-04: form login SSO — username + password + kode OTP (6 digit dari
// authenticator atau otp.mjs) -> Keycloak -> POST /auth/exchange -> sesi cookie.
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import { requestUserToken } from '../services/keycloak.js'
import { useToast } from '../composables/useToast.js'
import BaseInput from '../components/BaseInput.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const { push } = useToast()

const username = ref('')
const password = ref('')
const totp = ref('')
const busy = ref(false)
const formError = ref('')

async function submit() {
  if (busy.value) return
  busy.value = true
  formError.value = ''
  try {
    if (!/^[0-9]{6}$/.test(totp.value.trim())) {
      throw new Error('Kode OTP harus 6 digit angka.')
    }
    const userToken = await requestUserToken({
      username: username.value,
      password: password.value,
      totp: totp.value,
    })
    await auth.exchangeWithToken(userToken)
    push(`Selamat datang, ${auth.displayName}.`, 'ok')
    router.replace(String(route.query.redirect ?? '/'))
  } catch (err) {
    formError.value = err.message
    push(err.message, 'error')
  } finally {
    password.value = ''
    totp.value = ''
    busy.value = false
  }
}
</script>

<template>
  <div class="grid min-h-screen lg:grid-cols-[460px_minmax(0,1fr)]">
    <!-- Panel kiri gelap bergaya Peladen -->
    <section class="peladen-dark-surface flex flex-col justify-between gap-10 px-8 py-10 text-[#b7bdc8] lg:px-11 lg:py-12">
      <div class="flex items-center gap-3">
        <span
          class="flex h-7 w-7 items-center justify-center rounded-md bg-[#3b7be8] text-white shadow-[0_0_20px_rgba(59,123,232,0.55)]"
          aria-hidden="true"
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 3l7 4v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V7l7-4z" />
            <circle cx="12" cy="11.5" r="2" fill="currentColor" stroke="none" />
          </svg>
        </span>
        <div>
          <span class="block text-sm font-bold tracking-[0.04em] text-white">PELADEN</span>
          <span class="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#9dbcef]">OTP · SSO ASN</span>
        </div>
      </div>

      <div class="space-y-4">
        <span class="inline-flex items-center gap-2 rounded-md border border-[#3b7be8]/30 bg-[#3b7be8]/10 px-2.5 py-1 font-mono text-[11px] text-[#9dbcef]">
          <span class="h-1.5 w-1.5 rounded-full bg-[#3b7be8] shadow-[0_0_8px_#3b7be8]" />
          Keycloak Realm: satriya
        </span>
        <h1 class="text-[26px] font-bold leading-[1.22] tracking-tight text-white">
          Konsol Token OTP<br />Pemerintah Daerah DIY
        </h1>
        <p class="max-w-sm text-[14px] leading-relaxed text-[#b7bdc8]">
          Otentikasi terpadu dan generator kode TOTP terenkripsi lokal untuk akses layanan internal ASN DIY.
        </p>
      </div>

      <div class="flex items-center justify-between border-t border-white/10 pt-5 text-xs text-[#7b818c]">
        <span>Diskominfo DIY</span>
        <span class="font-mono">PT JMC Indonesia</span>
      </div>
    </section>

    <!-- Panel kanan form login -->
    <section class="peladen-light-grid flex items-center justify-center px-4 py-10">
      <div class="w-full max-w-[400px] rounded-xl border border-[#dfe2e7] bg-white p-7 shadow-[0_12px_36px_rgba(22,25,31,0.06)]">
        <div class="mb-6">
          <p class="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#2563c9]">
            Single Sign-On
          </p>
          <h2 class="mt-1 text-xl font-bold tracking-tight text-[#1b1e24]">Masuk — ASN DIY</h2>
          <p class="mt-1.5 text-[13px] leading-relaxed text-[#5b6270]">
            Masukkan kredensial <span class="font-mono text-xs text-[#1b1e24]">satriya</span> dan kode OTP 6 digit dari authenticator atau <span class="font-mono text-xs text-[#1b1e24]">otp.mjs</span>.
          </p>
        </div>

        <form class="space-y-4" @submit.prevent="submit">
          <BaseInput v-model="username" label="Username / NIP" required autocomplete="username" />
          <BaseInput v-model="password" label="Password" type="password" required autocomplete="current-password" />
          <BaseInput
            v-model="totp" label="Kode OTP" required
            inputmode="numeric" autocomplete="one-time-code" placeholder="6 digit angka"
          />

          <div
            v-if="formError"
            class="rounded-md border border-[#efc4c4] bg-[#fff7f7] px-3 py-2 text-xs font-medium text-[#b42f2f]"
          >
            {{ formError }}
          </div>

          <button
            type="submit"
            :disabled="busy"
            class="w-full rounded-md bg-[#2563c9] px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#1f55ad] focus:outline-none focus:ring-3 focus:ring-[#eaf1fd] disabled:cursor-not-allowed disabled:opacity-55"
          >
            {{ busy ? 'Memverifikasi kredensial…' : 'Masuk ke Konsol' }}
          </button>
        </form>
      </div>
    </section>
  </div>
</template>
