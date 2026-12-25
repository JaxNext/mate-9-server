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
const selected = ref<number[]>([])
const boxes = ref<Box[]>([])
const pickerOpen = ref(false)
const busy = ref(false)

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [res, all] = await Promise.all([
      $fetch<{ box: Box; items: Item[] }>(`/api/boxes/${route.params.id}`),
      $fetch<{ boxes: Box[] }>('/api/boxes').catch(() => ({ boxes: [] as Box[] })),
    ])
    box.value = res.box
    items.value = res.items
    boxes.value = all.boxes
  } catch (err: any) {
    error.value = err?.data?.statusMessage || '储物盒不存在或已删除'
  } finally {
    loading.value = false
  }
}

onMounted(load)

function toggle(id: number) {
  const index = selected.value.indexOf(id)
  if (index >= 0) selected.value.splice(index, 1)
  else selected.value.push(id)
}

function selectAll() {
  selected.value = selected.value.length === items.value.length ? [] : items.value.map((item) => item.id)
  if (!selected.value.length) return
  ensure()
}

async function moveTo(boxId: number) {
  pickerOpen.value = false
  if (boxId === box.value?.id) {
    toast.show('它们已经在这个盒子里')
    return
  }
  busy.value = true
  try {
    await api('/api/items/batch', { method: 'POST', body: { itemIds: selected.value, boxId } })
    toast.show('已移动')
    selected.value = []
    await load()
  } catch (err: any) {
    toast.show(err?.data?.statusMessage || '移动失败')
  } finally {
    busy.value = false
  }
}

async function unbox() {
  busy.value = true
  try {
    await api('/api/items/batch', { method: 'POST', body: { itemIds: selected.value, boxId: null } })
    toast.show('已移出盒子，可在「未入盒物品」里看到')
    selected.value = []
    await load()
  } catch (err: any) {
    toast.show(err?.data?.statusMessage || '移出失败')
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
  <div class="mx-auto min-h-dvh w-full max-w-md pb-44">
    <AppBar :title="box ? `管理 · ${box.name}` : '管理盒内物品'" back>
      <template #actions>
        <NuxtLink
          v-if="box"
          :to="`/manage/item/new?boxId=${box.id}`"
          aria-label="新增物品"
          class="flex h-10 w-10 items-center justify-center rounded-full text-primary active:bg-primary-container"
        >
          <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </NuxtLink>
      </template>
    </AppBar>

    <p v-if="loading" class="px-4 py-10 text-center text-sm text-on-surface-variant">加载中…</p>
    <p v-else-if="error" class="px-4 py-10 text-center text-sm text-on-surface">{{ error }}</p>

    <template v-else>
      <div class="flex items-center justify-between px-4 pt-3 pb-2">
        <button type="button" class="text-xs font-medium text-primary" @click="selectAll">
          {{ selected.length === items.length && items.length ? '取消全选' : '全选' }}
        </button>
        <span class="text-xs text-on-surface-variant">{{ items.length }} 件 · 已选 {{ selected.length }}</span>
      </div>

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

      <EmptyState v-if="!items.length" text="这个盒子还是空的" hint="点右上角 + 添加物品" />
    </template>

    <SelectionBar
      :count="selected.length"
      :busy="busy"
      @move="pickerOpen = true"
      @unbox="unbox"
      @remove="removeSelected"
      @cancel="selected = []"
    />

    <BoxPickerSheet :open="pickerOpen" :boxes="boxes" @select="moveTo" @close="pickerOpen = false" />
  </div>
</template>
