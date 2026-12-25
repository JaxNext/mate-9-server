<script setup lang="ts">
withDefaults(defineProps<{ text: string; hint?: string }>(), { hint: '' })
</script>

<template>
  <div class="flex flex-col items-center justify-center px-6 py-14 text-center">
    <svg
      viewBox="0 0 24 24"
      class="h-10 w-10 text-outline-variant"
      fill="none"
      stroke="currentColor"
      stroke-width="1.4"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d="M3.5 8.5 12 4l8.5 4.5v7L12 20l-8.5-4.5v-7Z" />
      <path d="M3.5 8.5 12 13l8.5-4.5M12 13v7" />
    </svg>
    <p class="mt-3 text-sm font-medium text-on-surface">{{ text }}</p>
    <p v-if="hint" class="mt-1 text-xs leading-relaxed text-on-surface-variant">{{ hint }}</p>
    <slot />
  </div>
</template>
