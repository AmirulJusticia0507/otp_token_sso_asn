<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'

const auth = useAuthStore()
const router = useRouter()
const mobileNavOpen = ref(false)

// Nav repo ini: hanya yang ada rutenya (scope = form OTP saja).
const nav = [
  { to: '/', label: 'Generate OTP' },
  { to: '/login', label: 'Masuk', guestOnly: true },
]

const badgeClass = computed(() =>
  auth.isAdmin
    ? 'border-[#b9dcc8] bg-[#f2faf5] text-[#2b7a4f]'
    : 'border-[#d3e1f8] bg-[#eaf1fd] text-[#1a4a99]',
)

async function signOut() {
  await auth.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <div class="min-h-screen peladen-light-grid text-[#1b1e24] lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
    <!-- Backdrop mobile -->
    <div
      v-if="mobileNavOpen"
      class="fixed inset-0 z-30 bg-[#16191f]/60 backdrop-blur-xs lg:hidden"
      @click="mobileNavOpen = false"
    />

    <!-- Sidebar gelap ala Peladen -->
    <aside
      class="peladen-dark-surface fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-white/10 px-3 py-4 text-[#b7bdc8] transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0"
      :class="mobileNavOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="flex items-center justify-between px-2 py-1">
        <div class="flex items-center gap-2.5">
          <span
            class="flex h-6 w-6 items-center justify-center rounded-md bg-[#3b7be8] text-white shadow-[0_0_16px_rgba(59,123,232,0.55)]"
            aria-hidden="true"
          >
            <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 3l7 4v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V7l7-4z" />
              <circle cx="12" cy="11.5" r="2" fill="currentColor" stroke="none" />
            </svg>
          </span>
          <div class="leading-tight">
            <span class="block text-[13px] font-bold tracking-[0.04em] text-white">PELADEN</span>
            <span class="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#9dbcef]">OTP · Satriya</span>
          </div>
        </div>
        <button
          type="button"
          class="rounded p-1 text-[#8b919c] hover:text-white lg:hidden"
          aria-label="Tutup menu"
          @click="mobileNavOpen = false"
        >
          ✕
        </button>
      </div>

      <nav class="mt-5 flex-1 space-y-4">
        <div>
          <p class="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#7b818c]">
            Layanan Keamanan
          </p>
          <div class="space-y-1">
            <template v-for="item in nav" :key="item.label">
              <RouterLink
                v-if="item.to && (!item.guestOnly || !auth.isAuthenticated)"
                :to="item.to"
                class="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium text-[#b7bdc8] transition hover:bg-white/5 hover:text-white"
                active-class="bg-[#262b34] text-white shadow-[inset_2px_0_0_#3b7be8]"
                @click="mobileNavOpen = false"
              >
                <span class="h-1.5 w-1.5 rounded-full bg-[#3b7be8]" />
                <span>{{ item.label }}</span>
              </RouterLink>
            </template>
          </div>
        </div>
      </nav>

      <div class="mt-auto border-t border-[#262b34] pt-3 px-2 text-[13px]">
        <p class="truncate font-semibold text-white">{{ auth.displayName }}</p>
        <p class="mt-0.5 truncate font-mono text-[11px] text-[#8b919c]">{{ auth.identity?.nip || '—' }}</p>
        <span :class="['mt-2 inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] font-medium', badgeClass]">
          <span class="h-1.5 w-1.5 rounded-full bg-current" />
          {{ auth.role || '—' }}
        </span>
        <button
          type="button"
          @click="signOut"
          class="mt-3 block text-left text-xs font-medium text-[#8b919c] transition hover:text-white"
        >
          Keluar dari sesi →
        </button>
      </div>
    </aside>

    <!-- Area Konten -->
    <div class="flex min-w-0 flex-1 flex-col">
      <header class="sticky top-0 z-20 flex h-[52px] shrink-0 items-center gap-3 border-b border-[#dfe2e7] bg-white/85 px-4 backdrop-blur-md lg:px-6">
        <button
          type="button"
          class="rounded-md border border-[#dfe2e7] bg-white px-2 py-1 text-xs font-medium text-[#3a404a] hover:bg-[#f7f8fa] lg:hidden"
          aria-label="Buka menu"
          @click="mobileNavOpen = true"
        >
          ☰
        </button>
        <div class="flex items-center gap-2 text-[13px]">
          <span class="font-semibold text-[#1b1e24]">Token TOTP</span>
          <span class="text-[#dfe2e7]">/</span>
          <span class="text-[#5b6270]">Pemerintah Daerah DIY</span>
        </div>
        <div class="ml-auto flex items-center gap-2">
          <span class="hidden items-center gap-1.5 rounded-md border border-[#d3e1f8] bg-[#eaf1fd] px-2.5 py-1 font-mono text-[11px] font-medium text-[#1a4a99] sm:inline-flex">
            <span class="h-1.5 w-1.5 rounded-full bg-[#2563c9]" />
            realm: satriya
          </span>
        </div>
      </header>

      <main class="mx-auto w-full max-w-5xl flex-1 px-4 py-6 lg:px-6 lg:py-7">
        <slot />
      </main>
    </div>
  </div>
</template>
