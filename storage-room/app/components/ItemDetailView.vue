<script setup lang="ts">
import type { Item } from '~/types'

const props = defineProps<{ itemId: number }>()

const api = useApi()
const router = useRouter()
const toast = useToast()
const { ensure } = useIdentity()

const item = ref<Item | null>(null)
const loading = ref(true)
const error = ref('')
const confirmOpen = ref(false)
const busy = ref(false)

async function load() {
  loading.value = true
  error.value = ''
  try {
    item.value = await $fetch<Item>(`/api/items/${props.itemId}`)
  } catch (err: any) {
    error.value = err?.data?.statusMessage || '物品不存在或已删除'
  } finally {
    loading.value = false
  }
}

onMounted(load)
watch(() => props.itemId, load)

async function changeQuantity(delta: number) {
  const current = item.value
  if (!current || busy.value) return
  if (!ensure()) return
  const next = current.quantity + delta
  if (next < 0) return

  busy.value = true
  try {
    item.value = await api<Item>(`/api/items/${current.id}`, { method: 'PATCH', body: { quantity: next } })
  } catch (err: any) {
    toast.show(err?.data?.statusMessage || '修改数量失败')
  } finally {
    busy.value = false
  }
}

async function remove() {
  const current = item.value
  if (!current) return
  confirmOpen.value = false
  busy.value = true
  try {
    await api(`/api/items/${current.id}`, { method: 'DELETE' })
    toast.show('已移到回收站')
    router.replace(current.boxId ? `/box/${current.boxId}` : '/items')
  } catch (err: any) {
    toast.show(err?.data?.statusMessage || '删除失败')
  } finally {
    busy.value = false
  }
}

function openEdit() {
  if (!item.value) return
  if (!ensure()) return
  navigateTo(`/manage/item/${item.value.id}/edit`)
}
</script>

<template>
  <div v-if="loading" class="px-4 py-10 text-center text-sm text-on-surface-variant">加载中…</div>

  <div v-else-if="error" class="px-4 py-14 text-center">
    <p class="text-sm font-medium text-on-surface">{{ error }}</p>
    <NuxtLink to="/" class="mt-4 inline-block rounded-full bg-primary-container px-4 py-2 text-sm text-on-primary-container">
      返回首页
    </NuxtLink>
  </div>

  <div v-else-if="item" class="pb-28">
    <div class="relative aspect-square w-full bg-surface-container-high">
      <img v-if="item.photoPath" :src="item.photoPath" :alt="item.name" class="h-full w-full object-contain" />
      <div v-else class="flex h-full w-full items-center justify-center">
        <svg
          viewBox="0 0 24 24"
          class="h-14 w-14 text-outline-variant"
          fill="none"
          stroke="currentColor"
          stroke-width="1.3"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M3.5 8.5 12 4l8.5 4.5v7L12 20l-8.5-4.5v-7Z" />
          <path d="M3.5 8.5 12 13l8.5-4.5M12 13v7" />
        </svg>
      </div>
    </div>

    <div class="space-y-4 px-4 pt-4">
      <div>
        <h2 class="text-xl font-medium text-on-surface">{{ item.name }}</h2>
        <p class="mt-1 flex flex-wrap items-center gap-1.5">
          <span
            v-for="tag in item.tags"
            :key="tag.id"
            class="rounded-full bg-secondary-container px-2 py-0.5 text-xs text-on-secondary-container"
          >
            {{ tag.name }}
          </span>
          <span v-if="!item.tags.length" class="text-xs text-on-surface-variant">未设置标签</span>
        </p>
      </div>

      <div class="flex items-center justify-between rounded-2xl bg-surface-container-low px-4 py-3">
        <span class="text-sm text-on-surface-variant">数量</span>
        <span class="flex items-center gap-3">
          <button
            type="button"
            aria-label="减少"
            class="flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-high text-on-surface active:scale-95 disabled:opacity-40"
            :disabled="busy || item.quantity <= 0"
            @click="changeQuantity(-1)"
          >
            −
          </button>
          <span class="min-w-8 text-center text-lg font-medium text-on-surface">{{ item.quantity }}</span>
          <button
            type="button"
            aria-label="增加"
            class="flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-high text-on-surface active:scale-95 disabled:opacity-40"
            :disabled="busy"
            @click="changeQuantity(1)"
          >
            +
          </button>
        </span>
      </div>

      <div class="rounded-2xl bg-surface-container-low px-4 py-3">
        <p class="text-xs text-on-surface-variant">存放位置</p>
        <template v-if="item.boxId">
          <NuxtLink :to="`/box/${item.boxId}`" class="mt-1 flex items-center gap-1 text-sm font-medium text-primary">
            {{ item.boxName }}
            <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </NuxtLink>
          <p class="mt-0.5 text-xs text-on-surface-variant">{{ item.boxPosition || '未填写货架位置' }}</p>
        </template>
        <template v-else>
          <p class="mt-1 text-sm font-medium text-on-surface">{{ item.location || '未填写' }}</p>
          <p class="mt-0.5 text-xs text-on-surface-variant">未入盒（大件 / 散件）</p>
        </template>
      </div>

      <div v-if="item.notes" class="rounded-2xl bg-surface-container-low px-4 py-3">
        <p class="text-xs text-on-surface-variant">备注</p>
        <p class="mt-1 text-sm leading-relaxed whitespace-pre-wrap text-on-surface">{{ item.notes }}</p>
      </div>

      <p class="px-1 text-[11px] text-on-surface-variant">
        由 {{ item.createdBy || '未知' }} 录入 · 更新于 {{ item.updatedAt }}
      </p>

      <button
        type="button"
        class="w-full rounded-2xl py-2.5 text-sm text-error active:bg-error-container"
        @click="confirmOpen = true"
      >
        删除这件物品
      </button>
    </div>

    <div class="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-md px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
      <button
        type="button"
        class="w-full rounded-2xl bg-primary py-3 text-base font-medium text-on-primary shadow-lg active:scale-[0.99]"
        @click="openEdit"
      >
        编辑
      </button>
    </div>

    <ConfirmDialog
      :open="confirmOpen"
      title="删除这件物品？"
      message="会移到回收站，30 天内可以恢复。恢复后不会自动回到原盒子。"
      confirm-text="删除"
      danger
      @cancel="confirmOpen = false"
      @confirm="remove"
    />
  </div>
</template>
