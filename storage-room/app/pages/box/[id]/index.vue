<script setup lang="ts">
import type { Box, Item } from '~/types'

const route = useRoute()
const api = useApi()
const toast = useToast()
const { ensure } = useIdentity()

const box = ref<Box | null>(null)
const items = ref<Item[]>([])
const loading = ref(true)
const error = ref('')
const q = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await $fetch<{ box: Box; items: Item[] }>(`/api/boxes/${route.params.id}`)
    box.value = res.box
    items.value = res.items
  } catch (err: any) {
    error.value = err?.data?.statusMessage || '储物盒不存在或已删除'
  } finally {
    loading.value = false
  }
}

onMounted(load)

const filtered = computed(() => {
  const keyword = q.value.trim().toLowerCase()
  if (!keyword) return items.value
  return items.value.filter(
    (item) =>
      item.name.toLowerCase().includes(keyword) || item.tags.some((tag) => tag.name.toLowerCase().includes(keyword)),
  )
})

async function step(item: Item, delta: number) {
  if (!ensure()) return
  const next = item.quantity + delta
  if (next < 0) return
  const index = items.value.findIndex((entry) => entry.id === item.id)
  try {
    const updated = await api<Item>(`/api/items/${item.id}`, { method: 'PATCH', body: { quantity: next } })
    if (index >= 0) items.value[index] = { ...updated, boxName: box.value?.name ?? null, boxPosition: box.value?.position ?? null }
  } catch (err: any) {
    toast.show(err?.data?.statusMessage || '修改数量失败')
  }
}
</script>

<template>
  <div class="mx-auto min-h-dvh w-full max-w-md pb-8">
    <AppBar :title="box?.name || '储物盒'" back>
      <template #actions>
        <NuxtLink
          v-if="box"
          :to="`/manage/box/${box.id}/edit`"
          aria-label="编辑盒子"
          class="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant active:bg-surface-container"
        >
          <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 20h4l10-10a2.8 2.8 0 0 0-4-4L4 16v4Z" />
            <path d="M14 6l4 4" />
          </svg>
        </NuxtLink>
        <NuxtLink
          v-if="box"
          :to="`/manage/item/new?boxId=${box.id}`"
          aria-label="往这个盒子添加物品"
          class="flex h-10 w-10 items-center justify-center rounded-full text-primary active:bg-primary-container"
        >
          <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </NuxtLink>
      </template>
    </AppBar>

    <div v-if="loading" class="px-4 py-10 text-center text-sm text-on-surface-variant">加载中…</div>

    <div v-else-if="error" class="px-4 py-14 text-center">
      <p class="text-sm font-medium text-on-surface">{{ error }}</p>
      <NuxtLink to="/" class="mt-4 inline-block rounded-full bg-primary-container px-4 py-2 text-sm text-on-primary-container">
        返回首页
      </NuxtLink>
    </div>

    <template v-else-if="box">
      <div class="flex items-center justify-between px-4 py-2.5">
        <p class="min-w-0 truncate text-xs text-on-surface-variant">{{ box.position || '未填写货架位置' }}</p>
        <p class="shrink-0 text-xs text-on-surface-variant">{{ items.length }} 件物品</p>
      </div>

      <div v-if="items.length > 1" class="px-4 pb-2">
        <label class="flex items-center gap-2 rounded-full bg-surface-container px-3.5 py-2">
          <svg viewBox="0 0 24 24" class="h-4 w-4 shrink-0 text-on-surface-variant" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4.5 4.5" />
          </svg>
          <input
            v-model="q"
            type="search"
            placeholder="在这个盒子里搜"
            class="min-w-0 flex-1 bg-transparent text-sm text-on-surface outline-none placeholder:text-outline-variant"
          />
        </label>
      </div>

      <div class="space-y-1.5 px-4">
        <ItemRow
          v-for="item in filtered"
          :key="item.id"
          :item="item"
          :to="`/box/${box.id}/item/${item.id}`"
          stepper
          @step="(delta) => step(item, delta)"
        />
      </div>

      <EmptyState
        v-if="!items.length"
        text="这个盒子还是空的"
        hint="点右上角 + 把东西录进来，拍照记录更方便找"
      />
      <EmptyState v-else-if="!filtered.length" text="盒内没有匹配的物品" />
    </template>
  </div>
</template>
