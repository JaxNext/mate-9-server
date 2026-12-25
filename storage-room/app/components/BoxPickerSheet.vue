<script setup lang="ts">
import type { Box } from '~/types'

withDefaults(defineProps<{ open: boolean; boxes: Box[]; title?: string }>(), { title: '移到哪个盒子？' })
defineEmits<{ select: [boxId: number]; close: [] }>()
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50 flex items-end justify-center bg-scrim/40" @click.self="$emit('close')">
      <div class="max-h-[70vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-surface-container-low px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div class="mx-auto h-1 w-10 rounded-full bg-surface-container-highest"></div>
        <p class="pt-3 pb-1 text-center text-sm font-medium text-on-surface">{{ title }}</p>

        <div class="space-y-1.5 pt-2">
          <button
            v-for="box in boxes"
            :key="box.id"
            type="button"
            class="flex w-full items-center gap-2 rounded-2xl bg-surface-container px-3 py-2.5 text-left active:bg-surface-container-high"
            @click="$emit('select', box.id)"
          >
            <span class="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg bg-surface-container-highest">
              <img v-if="box.photoPath" :src="box.photoPath" :alt="box.name" class="h-full w-full object-cover" />
            </span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-medium text-on-surface">{{ box.name }}</span>
              <span class="block truncate text-xs text-on-surface-variant">{{ box.position || '未填写位置' }}</span>
            </span>
            <span class="shrink-0 text-xs text-on-surface-variant">{{ box.itemCount }} 件</span>
          </button>
        </div>

        <p v-if="!boxes.length" class="py-6 text-center text-sm text-on-surface-variant">还没有储物盒</p>

        <button
          type="button"
          class="mt-3 w-full rounded-2xl py-2.5 text-sm text-on-surface-variant active:bg-surface-container"
          @click="$emit('close')"
        >
          取消
        </button>
      </div>
    </div>
  </Teleport>
</template>
