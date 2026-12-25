<script setup lang="ts">
import type { Box } from '~/types'

const api = useApi()
const toast = useToast()
const { memberName, sheetOpen } = useIdentity()

const boxes = ref<Box[]>([])
const unboxedCount = ref(0)
const loading = ref(true)
const pendingDelete = ref<Box | null>(null)
const busy = ref(false)

async function load() {
  loading.value = true
  const res = await $fetch<{ boxes: Box[]; unboxedCount: number }>('/api/boxes').catch(() => ({
    boxes: [] as Box[],
    unboxedCount: 0,
  }))
  boxes.value = res.boxes
  unboxedCount.value = res.unboxedCount
  loading.value = false
}

onMounted(load)

async function confirmDelete() {
  const target = pendingDelete.value
  pendingDelete.value = null
  if (!target) return

  busy.value = true
  try {
    await api(`/api/boxes/${target.id}`, { method: 'DELETE' })
    toast.show('盒子已移到回收站，物品变成未入盒')
    await load()
  } catch (err: any) {
    toast.show(err?.data?.statusMessage || '删除失败')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="mx-auto min-h-dvh w-full max-w-md pb-24">
    <AppBar title="管理">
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

    <button
      v-if="!memberName"
      type="button"
      class="mx-4 mt-3 flex w-[calc(100%-2rem)] items-center gap-2 rounded-2xl bg-primary-container px-3.5 py-2.5 text-left"
      @click="sheetOpen = true"
    >
      <span class="text-sm text-on-primary-container">先输入名字，才能录入和修改</span>
      <span class="ml-auto shrink-0 text-xs font-medium text-on-primary-container">去设置</span>
    </button>

    <section class="px-4 pt-4">
      <div class="flex items-center justify-between pb-2">
        <h2 class="text-sm font-medium text-on-surface">储物盒</h2>
        <NuxtLink
          to="/manage/box/new"
          class="rounded-full bg-primary-container px-3 py-1.5 text-xs font-medium text-on-primary-container"
        >
          + 新建储物盒
        </NuxtLink>
      </div>

      <div v-if="loading" class="py-8 text-center text-sm text-on-surface-variant">加载中…</div>

      <div v-else class="space-y-1.5">
        <div
          v-for="box in boxes"
          :key="box.id"
          class="flex items-center gap-2 rounded-2xl bg-surface-container-low py-2 pr-2 pl-3"
        >
          <span
            class="h-9 w-1.5 shrink-0 rounded-full"
            :style="{ backgroundColor: box.color || 'var(--md-sys-color-surface-container-highest)' }"
          ></span>
          <NuxtLink :to="`/box/${box.id}`" class="min-w-0 flex-1 py-1">
            <span class="block truncate text-sm font-medium text-on-surface">{{ box.name }}</span>
            <span class="block truncate text-xs text-on-surface-variant">
              {{ box.position || '未填写位置' }} · {{ box.itemCount }} 件
            </span>
          </NuxtLink>
          <NuxtLink
            :to="`/manage/box/${box.id}/items`"
            aria-label="管理盒内物品"
            class="flex h-9 w-9 items-center justify-center rounded-full text-on-surface-variant active:bg-surface-container"
          >
            <svg viewBox="0 0 24 24" class="h-4.5 w-4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M8.5 6h12M8.5 12h12M8.5 18h12" />
              <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
              <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
              <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
            </svg>
          </NuxtLink>
          <NuxtLink
            :to="`/manage/box/${box.id}/edit`"
            aria-label="编辑储物盒"
            class="flex h-9 w-9 items-center justify-center rounded-full text-on-surface-variant active:bg-surface-container"
          >
            <svg viewBox="0 0 24 24" class="h-4.5 w-4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 20h4l10-10a2.8 2.8 0 0 0-4-4L4 16v4Z" />
              <path d="M14 6l4 4" />
            </svg>
          </NuxtLink>
          <button
            type="button"
            aria-label="删除储物盒"
            class="flex h-9 w-9 items-center justify-center rounded-full text-error active:bg-error-container"
            @click="pendingDelete = box"
          >
            <svg viewBox="0 0 24 24" class="h-4.5 w-4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <path d="M5 7h14M10 7V5h4v2M6.5 7l.8 12.2A1.8 1.8 0 0 0 9.1 21h5.8a1.8 1.8 0 0 0 1.8-1.8L17.5 7" />
            </svg>
          </button>
        </div>

        <EmptyState v-if="!boxes.length" text="还没有储物盒" hint="先建盒子，再往里放东西" />
      </div>
    </section>

    <section class="px-4 pt-5">
      <NuxtLink
        to="/items"
        class="flex items-center justify-between rounded-2xl bg-surface-container-low px-4 py-3 active:bg-surface-container"
      >
        <span class="text-sm font-medium text-on-surface">未入盒物品</span>
        <span class="flex items-center gap-1 text-xs text-on-surface-variant">
          {{ unboxedCount }} 件
          <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </span>
      </NuxtLink>
    </section>

    <ConfirmDialog
      :open="!!pendingDelete"
      title="删除这个储物盒？"
      :message="`「${pendingDelete?.name ?? ''}」会移到回收站，30 天内可恢复；盒内 ${pendingDelete?.itemCount ?? 0} 件物品不会被删除，会变成未入盒物品。`"
      confirm-text="删除"
      danger
      @cancel="pendingDelete = null"
      @confirm="confirmDelete"
    />
  </div>
</template>
