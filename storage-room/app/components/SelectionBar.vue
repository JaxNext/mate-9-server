<script setup lang="ts">
withDefaults(defineProps<{ count: number; busy?: boolean; hideUnbox?: boolean }>(), {
  busy: false,
  hideUnbox: false,
})
defineEmits<{ move: []; unbox: []; remove: []; cancel: [] }>()
</script>

<template>
  <div
    class="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-md border-t border-outline-variant bg-surface-container-low px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
  >
    <div class="flex items-center justify-between">
      <span class="text-sm text-on-surface-variant">已选 {{ count }} 件</span>
      <button type="button" class="text-sm text-primary" @click="$emit('cancel')">退出整理</button>
    </div>
    <div class="mt-2 flex gap-2">
      <button
        type="button"
        :disabled="!count || busy"
        class="flex-1 rounded-2xl bg-primary py-2.5 text-sm font-medium text-on-primary disabled:opacity-40"
        @click="$emit('move')"
      >
        移入盒子
      </button>
      <button
        v-if="!hideUnbox"
        type="button"
        :disabled="!count || busy"
        class="flex-1 rounded-2xl bg-secondary-container py-2.5 text-sm font-medium text-on-secondary-container disabled:opacity-40"
        @click="$emit('unbox')"
      >
        移出盒子
      </button>
      <button
        type="button"
        :disabled="!count || busy"
        class="flex-1 rounded-2xl py-2.5 text-sm font-medium text-error active:bg-error-container disabled:opacity-40"
        @click="$emit('remove')"
      >
        删除
      </button>
    </div>
  </div>
</template>
