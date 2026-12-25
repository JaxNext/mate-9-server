<script setup lang="ts">
import type { Box } from '~/types'

defineProps<{ box: Box }>()
</script>

<template>
  <NuxtLink
    :to="`/box/${box.id}`"
    class="flex flex-col overflow-hidden rounded-2xl bg-surface-container-low active:bg-surface-container"
  >
    <span class="relative block aspect-square w-full bg-surface-container-high">
      <img v-if="box.photoPath" :src="box.photoPath" :alt="box.name" class="h-full w-full object-cover" loading="lazy" />
      <span v-else class="flex h-full w-full items-center justify-center">
        <svg
          viewBox="0 0 24 24"
          class="h-8 w-8 text-outline"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M3.5 8.5 12 4l8.5 4.5v7L12 20l-8.5-4.5v-7Z" />
          <path d="M3.5 8.5 12 13l8.5-4.5M12 13v7" />
        </svg>
      </span>
      <span
        class="absolute right-1.5 bottom-1.5 rounded-full bg-scrim/65 px-1.5 py-0.5 text-[10px] text-white"
      >
        {{ box.itemCount }} 件
      </span>
    </span>

    <span class="block px-2.5 py-2">
      <span class="block truncate text-sm font-medium text-on-surface">{{ box.name }}</span>
      <span class="mt-0.5 block truncate text-xs text-on-surface-variant">{{ box.position || '未填写位置' }}</span>
    </span>
  </NuxtLink>
</template>
