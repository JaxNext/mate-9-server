<script setup lang="ts">
import type { CalendarItem } from '~/types'

defineProps<{ item: CalendarItem }>()
const emit = defineEmits<{ toggle: []; more: [] }>()

function repeatText(item: CalendarItem) {
  if (item.calendar === 'lunar') return '每年（农历）'
  if (item.freq === 'none') return ''
  if (item.freq === 'daily') return '每天'
  if (item.freq === 'weekly') return item.interval === 3 ? '每三周' : item.interval === 2 ? '每两周' : '每周'
  if (item.freq === 'monthly') return '每月'
  return '每年'
}

function metaLine(item: CalendarItem) {
  const owner = item.members.length ? item.members.map((member) => member.name).join('、') : '全家'
  const parts = [item.allDay ? '全天' : item.startTime ?? '', owner, repeatText(item)]
  return parts.filter(Boolean).join(' · ')
}
</script>

<template>
  <li class="flex items-center gap-2 rounded-2xl bg-surface-container-low p-3 shadow-sm ring-1 ring-outline-variant">
    <button
      type="button"
      class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm transition active:scale-90"
      :class="[
        item.state === 'done'
          ? 'border-primary bg-primary text-on-primary'
          : item.state === 'skipped'
            ? 'border-outline-variant bg-surface-container-high text-on-surface-variant'
            : 'border-outline text-transparent',
      ]"
      :aria-label="item.state === 'done' ? '撤销完成' : '标记完成'"
      @click="emit('toggle')"
    >
      {{ item.state === 'skipped' ? '–' : '✓' }}
    </button>

    <NuxtLink :to="`/event/${item.eventId}`" class="min-w-0 flex-1 py-0.5">
      <span class="flex items-center gap-2">
        <span
          class="min-w-0 flex-1 truncate text-base font-medium"
          :class="item.state ? 'text-on-surface-variant line-through' : 'text-on-surface'"
        >
          {{ item.title }}
        </span>
        <span v-if="item.state === 'skipped'" class="shrink-0 rounded bg-surface-container-high px-1.5 py-0.5 text-[10px] text-on-surface-variant">
          已跳过
        </span>
      </span>
      <span class="mt-0.5 block truncate text-xs text-on-surface-variant">{{ metaLine(item) }}</span>
    </NuxtLink>

    <button
      type="button"
      class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-on-surface-variant active:bg-surface-container-high"
      aria-label="更多操作"
      @click="emit('more')"
    >
      ⋯
    </button>
  </li>
</template>
