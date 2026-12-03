<script setup>
// T-03.3: wadah toast global. Pasang sekali di App.vue (menyusul T-04).
import { useToast } from '../composables/useToast.js'

const { toasts, remove } = useToast()
const toneClass = (t) =>
  t === 'error' ? 'border-[#efc4c4] bg-[#fff7f7]/95 text-[#b42f2f]'
  : t === 'ok' ? 'border-[#b9dcc8] bg-[#f2faf5]/95 text-[#2b7a4f]'
  : 'border-[#dfe2e7] bg-white/95 text-[#1b1e24]'

const dotClass = (t) =>
  t === 'error' ? 'bg-[#c93b3b]'
  : t === 'ok' ? 'bg-[#2f9e62]'
  : 'bg-[#2563c9]'
</script>

<template>
  <div class="pointer-events-none fixed bottom-4 right-4 z-50 w-80 space-y-2">
    <div
      v-for="t in toasts" :key="t.id"
      :class="['pointer-events-auto rounded-lg border px-3.5 py-2.5 text-[13px] shadow-lg backdrop-blur-md transition', toneClass(t.tone)]"
    >
      <div class="flex items-start justify-between gap-2.5">
        <div class="flex items-center gap-2">
          <span :class="['h-2 w-2 shrink-0 rounded-full', dotClass(t.tone)]" />
          <span class="font-medium">{{ t.message }}</span>
        </div>
        <button type="button" class="text-xs opacity-60 transition hover:opacity-100" @click="remove(t.id)">✕</button>
      </div>
    </div>
  </div>
</template>
