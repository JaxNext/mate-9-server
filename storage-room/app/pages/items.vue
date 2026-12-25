<script setup lang="ts">
import type { Box, Item } from '~/types'

const api = useApi()
const toast = useToast()
const { ensure } = useIdentity()

const items = ref<Item[]>([])
const boxes = ref<Box[]>([])
const loading = ref(true)
const manage = ref(false)
const selected = ref<number[]>([])
const pickerOpen = ref(false)
const busy = ref(false)

async function load() {
  loading.value = true
  const [itemRes, boxRes] = await Promise.all([
    $fetch<{ items: Item[] }>('/api/items?unboxed=1').catch(() => ({ items: [] as Item[] })),
    $fetch<{ boxes: Box[] }>('/api/boxes').catch(() => ({ boxes: [] as Box[] })),
  ])
  items.value = itemRes.items
  boxes.value = boxRes.boxes
  loading.value = false
}

onMounted(load)

function toggleManage() {
  if (!manage.value && !ensure()) return
  manage.value = !manage.value
  selected.value = []
}

function toggle(id: number) {
  const index = selected.value.indexOf(id)
  if (index >= 0) selected.value.splice(index, 1)
  else selected.value.push(id)
}

async function moveTo(boxId: number) {
  pickerOpen.value = false
  busy.value = true
  try {
    await api('/api/items/batch', { method: 'POST', body: { itemIds: selected.value, boxId } })
    toast.show(`已移入「${boxes.value.find((box) => box.id === boxId)?.name ?? '盒子'}」`)
    selected.value = []
    await load()
  } catch (err: any) {
    toast.show(err?.data?.statusMessage || '移动失败')
  } finally {
    busy.value = false
  }
}

async function removeSelected() {
  if (!selected.value.length) return
  if (!window.confirm(`删除选中的 ${selected.value.length} 件物品？会移到回收站，30 天内可恢复。`)) return
  busy.value = true
  try {
    for (const id of [...selected.value]) await api(`/api/items/${id}`, { method: 'DELETE' })
    toast.show('已移到回收站')
    selected.value = []
    await load()
  } catch (err: any) {
    toast.show(err?.data?.statusMessage || '删除失败')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="mx-auto min-h-dvh w-full max-w-md" :class="manage ? 'pb-44' : 'pb-24'">
    <AppBar title="未入盒物品" back>
      <template #actions>
        <button
          v-if="items.length"
          type="button"
          class="rounded-full px-3 py-1.5 text-xs font-medium text-primary active:bg-primary-container"
          @click="toggleManage"
        >
          {{ manage ? '退出整理' : '整理' }}
        </button>
      </template>
    </AppBar>

    <p class="px-4 pt-3 pb-2 text-xs leading-relaxed text-on-surface-variant">
      这些是大件或散件，不方便放进储物盒；位置就是它们实际的存放地点。
    </p>

    <div v-if="loading" class="px-4 py-10 text-center text-sm text-on-surface-variant">加载中…</div>

    <template v-else>
      <div class="space-y-1.5 px-4">
        <ItemRow
          v-for="item in items"
          :key="item.id"
          :item="item"
          :to="`/item/${item.id}`"
          selectable
          :selected="selected.includes(item.id)"
          @toggle="toggle(item.id)"
        />
      </div>

      <EmptyState
        v-if="!items.length"
        text="没有未入盒的物品"
        hint="录入物品时选择「不入盒」，就能在这里统一管理大件和散件"
      >
        <NuxtLink
          to="/manage/item/new"
          class="mt-4 rounded-full bg-primary px-4 py-2 text-sm font-medium text-on-primary"
        >
          新增物品
        </NuxtLink>
      </EmptyState>
    </template>

    <SelectionBar
      v-if="manage"
      :count="selected.length"
      :busy="busy"
      hide-unbox
      @move="pickerOpen = true"
      @remove="removeSelected"
      @unbox="() => {}"
      @cancel="toggleManage"
    />

    <BoxPickerSheet :open="pickerOpen" :boxes="boxes" @select="moveTo" @close="pickerOpen = false" />
  </div>
</template>
