<script setup lang="ts">
import type { Item } from '~/types'

const props = withDefaults(
  defineProps<{
    item: Item
    to: string
    showBox?: boolean
    selectable?: boolean
    selected?: boolean
    stepper?: boolean
  }>(),
  { showBox: false, selectable: false, selected: false, stepper: false },
)

const emit = defineEmits<{ toggle: []; step: [delta: number] }>()

function onClick() {
  if (props.selectable) emit('toggle')
  else navigateTo(props.to)
}
</script>

<template>
  <div class="flex items-center gap-2 rounded-2xl bg-surface-container-low pr-2">
    <button
      v-if="selectable"
      type="button"
      class="ml-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border"
      :class="selected ? 'border-primary bg-primary text-on-primary' : 'border-outline text-transparent'"
      :aria-label="selected ? '取消选择' : '选择'"
      @click="emit('toggle')"
    >
      <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M5 12.5 10 17l9-10" />
      </svg>
    </button>

    <div
      class="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-2 pl-2 pr-1 active:bg-surface-container"
      role="button"
      tabindex="0"
      @click="onClick"
      @keydown.enter="onClick"
    >
      <span class="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-container-high">
        <img v-if="item.photoPath" :src="item.photoPath" :alt="item.name" class="h-full w-full object-cover" loading="lazy" />
        <svg
          v-else
          viewBox="0 0 24 24"
          class="h-6 w-6 text-outline"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M3.5 8.5 12 4l8.5 4.5v7L12 20l-8.5-4.5v-7Z" />
          <path d="M3.5 8.5 12 13l8.5-4.5M12 13v7" />
        </svg>
      </span>

      <span class="min-w-0 flex-1">
        <span class="flex items-baseline gap-1.5">
          <span class="truncate text-sm font-medium text-on-surface">{{ item.name }}</span>
          <span
            v-if="!stepper"
            class="shrink-0 rounded-full bg-surface-container-highest px-1.5 text-[11px] text-on-surface-variant"
          >
            ×{{ item.quantity }}
          </span>
        </span>
        <span class="mt-0.5 block truncate text-xs text-on-surface-variant">
          <template v-if="showBox">{{ item.boxName || item.location || '未入盒' }}</template>
          <template v-else>{{ item.location || '—' }}</template>
        </span>
        <span v-if="item.tags.length" class="mt-1 flex flex-wrap gap-1">
          <span
            v-for="tag in item.tags"
            :key="tag.id"
            class="rounded-full bg-secondary-container px-1.5 py-0.5 text-[10px] text-on-secondary-container"
          >
            {{ tag.name }}
          </span>
        </span>
      </span>
    </div>

    <span v-if="stepper" class="flex shrink-0 items-center gap-1.5">
      <button
        type="button"
        aria-label="减少数量"
        class="flex h-7 w-7 items-center justify-center rounded-full bg-surface-container-high text-on-surface active:scale-95 disabled:opacity-40"
        :disabled="item.quantity <= 0"
        @click.stop="emit('step', -1)"
      >
        −
      </button>
      <span class="min-w-6 text-center text-sm font-medium text-on-surface">{{ item.quantity }}</span>
      <button
        type="button"
        aria-label="增加数量"
        class="flex h-7 w-7 items-center justify-center rounded-full bg-surface-container-high text-on-surface active:scale-95"
        @click.stop="emit('step', 1)"
      >
        +
      </button>
    </span>

    <button
      v-else-if="!selectable"
      type="button"
      aria-label="查看详情"
      class="shrink-0 pr-1 text-outline"
      @click="onClick"
    >
      <svg
        viewBox="0 0 24 24"
        class="h-4 w-4"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M9 5l7 7-7 7" />
      </svg>
    </button>
  </div>
</template>
