<script setup>
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from './stores/auth.js'
import AppLayout from './layouts/AppLayout.vue'
import Toaster from './components/Toaster.vue'

// T-02.3: halaman publik (login) polos; selebihnya di dalam layout + guard.
const auth = useAuthStore()
const route = useRoute()
const bare = computed(() => route.meta.guestOnly || !auth.isAuthenticated)

onMounted(() => {
  if (auth.status === 'loading') auth.refresh()
})
</script>

<template>
  <AppLayout v-if="!bare">
    <RouterView />
  </AppLayout>
  <div v-else class="min-h-screen bg-[#f2f3f5] text-[#1b1e24]">
    <RouterView />
  </div>
  <Toaster />
</template>
