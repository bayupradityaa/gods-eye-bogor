<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import HomeView from './views/HomeView.vue'
import { initSmoothScroll, destroySmoothScroll } from '@/composables/useSmoothScroll'

onMounted(() => {
  // Defers its own cost: for reduced-motion users and touch devices this
  // resolves without ever fetching the scrolling chunk.
  initSmoothScroll()
})

onUnmounted(() => destroySmoothScroll())
</script>

<template>
  <HomeView />
</template>
