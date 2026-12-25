<script setup lang="ts">
import type { Tag } from '~/types'

interface Stats {
  boxCount: number
  itemCount: number
  unboxedCount: number
  tagCount: number
  trashCount: number
  photos: { files: number; bytes: number }
}

const api = useApi()
const toast = useToast()
const { memberName, sheetOpen } = useIdentity()
const { theme, toggle: toggleTheme } = useTheme()
const isDark = computed(() => theme.value === 'dark')

const tags = ref<Tag[]>([])
const stats = ref<Stats | null>(null)
const loading = ref(true)
const sheetVisible = ref(false)
const editingTag = ref<Tag | null>(null)

async function load() {
  const [tagList, stat] = await Promise.all([
    $fetch<Tag[]>('/api/tags').catch(() => [] as Tag[]),
    $fetch<Stats>('/api/stats').catch(() => null),
  ])
  tags.value = tagList
  stats.value = stat
  loading.value = false
}

onMounted(load)

function openNewTag() {
  editingTag.value = null
  sheetVisible.value = true
}

function openTag(tag: Tag) {
  editingTag.value = tag
  sheetVisible.value = true
}

const photoSize = computed(() => {
  const bytes = stats.value?.photos.bytes ?? 0
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
})
</script>

<template>
  <div class="mx-auto min-h-dvh w-full max-w-md pb-24">
    <AppBar title="设置" />

    <section class="px-4 pt-3">
      <button
        type="button"
        class="flex w-full items-center gap-3 rounded-2xl bg-surface-container-low px-4 py-3 text-left active:bg-surface-container"
        @click="sheetOpen = true"
      >
        <span class="flex h-11 w-11 items-center justify-center rounded-full bg-primary-container text-base font-medium text-on-primary-container">
          {{ memberName ? memberName.slice(0, 1) : '？' }}
        </span>
        <span class="min-w-0 flex-1">
          <span class="block truncate text-sm font-medium text-on-surface">{{ memberName || '还没有输入名字' }}</span>
          <span class="block text-xs text-on-surface-variant">
            {{ memberName ? '本机身份，仅用于记录谁录入' : '录入和修改前需要先输入名字' }}
          </span>
        </span>
        <span class="shrink-0 text-xs text-primary">{{ memberName ? '修改' : '去输入' }}</span>
      </button>
    </section>

    <section class="px-4 pt-4">
      <h2 class="pb-1 text-xs text-on-surface-variant">外观</h2>
      <div class="flex items-center justify-between rounded-2xl bg-surface-container-low px-4 py-3">
        <span class="text-sm text-on-surface">深色模式</span>
        <button
          type="button"
          :aria-label="isDark ? '切换到浅色模式' : '切换到深色模式'"
          class="flex h-9 w-9 items-center justify-center rounded-full bg-surface-container text-on-surface active:scale-95"
          @click="toggleTheme"
        >
          <svg v-if="isDark" viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
          </svg>
          <svg v-else viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
          </svg>
        </button>
      </div>
    </section>

    <section class="px-4 pt-4">
      <div class="flex items-center justify-between pb-1">
        <h2 class="text-xs text-on-surface-variant">标签（{{ tags.length }}）</h2>
        <button type="button" class="text-xs font-medium text-primary" @click="openNewTag">+ 新建标签</button>
      </div>

      <div v-if="loading" class="py-6 text-center text-sm text-on-surface-variant">加载中…</div>

      <div v-else-if="tags.length" class="space-y-1.5">
        <button
          v-for="tag in tags"
          :key="tag.id"
          type="button"
          class="flex w-full items-center justify-between rounded-2xl bg-surface-container-low px-4 py-2.5 text-left active:bg-surface-container"
          @click="openTag(tag)"
        >
          <span class="truncate text-sm text-on-surface">{{ tag.name }}</span>
          <span class="shrink-0 text-xs text-on-surface-variant">{{ tag.count ?? 0 }} 件</span>
        </button>
      </div>

      <p v-else class="rounded-2xl bg-surface-container-low px-4 py-4 text-center text-xs text-on-surface-variant">
        还没有标签。标签用在物品上，方便跨盒子筛选。
      </p>
    </section>

    <section class="px-4 pt-4">
      <h2 class="pb-1 text-xs text-on-surface-variant">数据</h2>
      <div class="rounded-2xl bg-surface-container-low px-4 py-3">
        <div class="grid grid-cols-3 gap-2 text-center">
          <div>
            <p class="text-lg font-medium text-on-surface">{{ stats?.boxCount ?? '—' }}</p>
            <p class="text-[11px] text-on-surface-variant">储物盒</p>
          </div>
          <div>
            <p class="text-lg font-medium text-on-surface">{{ stats?.itemCount ?? '—' }}</p>
            <p class="text-[11px] text-on-surface-variant">物品</p>
          </div>
          <div>
            <p class="text-lg font-medium text-on-surface">{{ stats?.unboxedCount ?? '—' }}</p>
            <p class="text-[11px] text-on-surface-variant">未入盒</p>
          </div>
        </div>
        <p class="mt-2 border-t border-outline-variant/60 pt-2 text-[11px] text-on-surface-variant">
          照片 {{ stats?.photos.files ?? 0 }} 张 · {{ photoSize }}，都存在家里的 Mate9 上
        </p>
      </div>

      <NuxtLink
        to="/trash"
        class="mt-2 flex items-center justify-between rounded-2xl bg-surface-container-low px-4 py-3 active:bg-surface-container"
      >
        <span class="text-sm text-on-surface">回收站</span>
        <span class="flex items-center gap-1 text-xs text-on-surface-variant">
          {{ stats?.trashCount ?? 0 }} 项
          <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </span>
      </NuxtLink>
    </section>

    <p class="px-6 pt-6 pb-2 text-center text-[11px] leading-relaxed text-on-surface-variant">
      数据保存在华为 Mate9 家庭服务器，删除的内容 30 天后自动彻底清除。
    </p>

    <TagSheet :open="sheetVisible" :tag="editingTag" @close="sheetVisible = false" @changed="load" />
  </div>
</template>
