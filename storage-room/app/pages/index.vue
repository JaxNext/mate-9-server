<script setup lang="ts">
import type { Box, Item, Tag } from '~/types'

const boxes = ref<Box[]>([])
const unboxedCount = ref(0)
const tags = ref<Tag[]>([])
const results = ref<Item[]>([])
const loading = ref(true)
const searching = ref(false)

const q = ref('')
const tagId = ref<number | null>(null)

const hasFilter = computed(() => !!q.value.trim() || tagId.value !== null)

async function loadHome() {
  const [home, tagList] = await Promise.all([
    $fetch<{ boxes: Box[]; unboxedCount: number }>('/api/boxes').catch(() => ({ boxes: [] as Box[], unboxedCount: 0 })),
    $fetch<Tag[]>('/api/tags').catch(() => [] as Tag[]),
  ])
  boxes.value = home.boxes
  unboxedCount.value = home.unboxedCount
  tags.value = tagList
  loading.value = false
}

let timer: ReturnType<typeof setTimeout> | null = null

watch([q, tagId], () => {
  if (timer) clearTimeout(timer)
  if (!hasFilter.value) {
    results.value = []
    searching.value = false
    return
  }
  searching.value = true
  timer = setTimeout(runSearch, 250)
})

async function runSearch() {
  const params = new URLSearchParams()
  if (q.value.trim()) params.set('q', q.value.trim())
  if (tagId.value) params.set('tag', String(tagId.value))
  try {
    const res = await $fetch<{ items: Item[] }>(`/api/items?${params.toString()}`)
    results.value = res.items
  } catch {
    results.value = []
  } finally {
    searching.value = false
  }
}

function clearFilter() {
  q.value = ''
  tagId.value = null
}

onMounted(loadHome)
</script>

<template>
  <div class="mx-auto min-h-dvh w-full max-w-md pb-20">
    <AppBar title="储物间">
      <template #actions>
        <NuxtLink
          to="/manage/item/new"
          aria-label="新增物品"
          class="flex h-10 w-10 items-center justify-center rounded-full text-primary active:bg-primary-container"
        >
          <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </NuxtLink>
      </template>
    </AppBar>

    <div class="sticky top-14 z-10 space-y-2 bg-background px-4 pt-2 pb-2">
      <div class="flex gap-2">
        <label class="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-surface-container px-3.5 py-2.5">
          <svg
            viewBox="0 0 24 24"
            class="h-4 w-4 shrink-0 text-on-surface-variant"
            fill="none"
            stroke="currentColor"
            stroke-width="1.9"
            stroke-linecap="round"
          >
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4.5 4.5" />
          </svg>
          <input
            v-model="q"
            type="search"
            placeholder="搜物品名称或标签"
            class="min-w-0 flex-1 bg-transparent text-sm text-on-surface outline-none placeholder:text-outline-variant"
          />
        </label>

        <select
          v-model="tagId"
          class="w-[92px] shrink-0 rounded-full bg-surface-container px-2 py-2.5 text-xs text-on-surface outline-none"
        >
          <option :value="null">全部标签</option>
          <option v-for="tag in tags" :key="tag.id" :value="tag.id">{{ tag.name }}</option>
        </select>
      </div>

      <button
        v-if="hasFilter"
        type="button"
        class="text-xs text-primary"
        @click="clearFilter"
      >
        清除筛选
      </button>
    </div>

    <div v-if="loading" class="px-4 py-10 text-center text-sm text-on-surface-variant">加载中…</div>

    <template v-else-if="hasFilter">
      <p class="px-4 pb-2 text-xs text-on-surface-variant">
        {{ searching ? '搜索中…' : `找到 ${results.length} 件物品` }}
      </p>
      <div class="space-y-1.5 px-4">
        <ItemRow v-for="item in results" :key="item.id" :item="item" :to="`/item/${item.id}`" show-box />
        <EmptyState
          v-if="!searching && !results.length"
          text="没有找到物品"
          hint="换个关键词，或者先把物品录入进去"
        />
      </div>
    </template>

    <template v-else>
      <section class="pt-1">
        <div class="flex items-baseline justify-between px-4 pb-2">
          <h2 class="text-sm font-medium text-on-surface">储物盒</h2>
          <NuxtLink to="/manage" class="text-xs text-primary">管理</NuxtLink>
        </div>

        <div v-if="boxes.length" class="grid grid-cols-2 gap-2.5 px-4">
          <BoxCard v-for="box in boxes" :key="box.id" :box="box" />
        </div>
        <EmptyState v-else text="还没有储物盒" hint="在「管理」里新建第一个盒子，然后往里装东西" />
      </section>

      <section class="px-4 pt-5">
        <NuxtLink
          to="/items"
          class="flex items-center justify-between rounded-2xl bg-surface-container-low px-4 py-3 active:bg-surface-container"
        >
          <span class="flex items-center gap-2.5">
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-tertiary-container">
              <svg
                viewBox="0 0 24 24"
                class="h-5 w-5 text-on-tertiary-container"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M4 7h16M4 12h10M4 17h7" />
              </svg>
            </span>
            <span class="min-w-0">
              <span class="block text-sm font-medium text-on-surface">未入盒物品</span>
              <span class="block text-xs text-on-surface-variant">大件、长件等不方便装箱的东西</span>
            </span>
          </span>
          <span class="flex items-center gap-1 text-xs text-on-surface-variant">
            {{ unboxedCount }} 件
            <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </span>
        </NuxtLink>
      </section>
    </template>
  </div>
</template>
