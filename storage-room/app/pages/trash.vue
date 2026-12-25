<script setup lang="ts">
import type { TrashData } from '~/types'

const api = useApi()
const toast = useToast()
const { ensure } = useIdentity()

const data = ref<TrashData>({ boxes: [], items: [], tags: [] })
const loading = ref(true)
const busy = ref(false)

async function load() {
  loading.value = true
  data.value = await $fetch<TrashData>('/api/trash').catch(() => ({ boxes: [], items: [], tags: [] }))
  loading.value = false
}

onMounted(load)

const total = computed(() => data.value.boxes.length + data.value.items.length + data.value.tags.length)

function dayOf(value: string) {
  return value.slice(0, 10)
}

async function restore(type: 'box' | 'item' | 'tag', id: number) {
  if (!ensure()) return
  busy.value = true
  try {
    await api('/api/trash/restore', { method: 'POST', body: { type, id } })
    toast.show(
      type === 'box' ? '盒子已恢复（空盒子）' : type === 'item' ? '物品已恢复为未入盒' : '标签已恢复',
    )
    await load()
  } catch (err: any) {
    toast.show(err?.data?.statusMessage || '恢复失败')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="mx-auto min-h-dvh w-full max-w-md pb-10">
    <AppBar title="回收站" back to="/settings" />

    <p class="px-4 pt-3 pb-2 text-xs leading-relaxed text-on-surface-variant">
      删除的内容会在这里保留 30 天，之后自动彻底删除。恢复盒子会得到空盒子；恢复物品会变成未入盒物品。
    </p>

    <p v-if="loading" class="px-4 py-10 text-center text-sm text-on-surface-variant">加载中…</p>

    <template v-else>
      <EmptyState v-if="!total" text="回收站是空的" hint="删除的盒子、物品和标签会出现在这里" />

      <template v-else>
        <section v-if="data.boxes.length" class="px-4 pt-2">
          <h2 class="pb-1.5 text-xs text-on-surface-variant">储物盒</h2>
          <div class="space-y-1.5">
            <div
              v-for="box in data.boxes"
              :key="`box-${box.id}`"
              class="flex items-center gap-2 rounded-2xl bg-surface-container-low px-4 py-2.5"
            >
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm text-on-surface">{{ box.name }}</p>
                <p class="text-[11px] text-on-surface-variant">
                  {{ box.position || '无位置' }} · {{ dayOf(box.purgeAt) }} 后清除
                </p>
              </div>
              <button
                type="button"
                :disabled="busy"
                class="shrink-0 rounded-full bg-primary-container px-3 py-1.5 text-xs font-medium text-on-primary-container disabled:opacity-50"
                @click="restore('box', box.id)"
              >
                恢复
              </button>
            </div>
          </div>
        </section>

        <section v-if="data.items.length" class="px-4 pt-4">
          <h2 class="pb-1.5 text-xs text-on-surface-variant">物品</h2>
          <div class="space-y-1.5">
            <div
              v-for="item in data.items"
              :key="`item-${item.id}`"
              class="flex items-center gap-2 rounded-2xl bg-surface-container-low px-3 py-2.5"
            >
              <span class="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-container-high">
                <img v-if="item.photoPath" :src="item.photoPath" :alt="item.name" class="h-full w-full object-cover" />
              </span>
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm text-on-surface">{{ item.name }} <span class="text-xs text-on-surface-variant">×{{ item.quantity }}</span></p>
                <p class="truncate text-[11px] text-on-surface-variant">
                  {{ item.location || '无位置' }} · {{ dayOf(item.purgeAt) }} 后清除
                </p>
              </div>
              <button
                type="button"
                :disabled="busy"
                class="shrink-0 rounded-full bg-primary-container px-3 py-1.5 text-xs font-medium text-on-primary-container disabled:opacity-50"
                @click="restore('item', item.id)"
              >
                恢复
              </button>
            </div>
          </div>
        </section>

        <section v-if="data.tags.length" class="px-4 pt-4">
          <h2 class="pb-1.5 text-xs text-on-surface-variant">标签</h2>
          <div class="space-y-1.5">
            <div
              v-for="tag in data.tags"
              :key="`tag-${tag.id}`"
              class="flex items-center gap-2 rounded-2xl bg-surface-container-low px-4 py-2.5"
            >
              <p class="min-w-0 flex-1 truncate text-sm text-on-surface">{{ tag.name }}</p>
              <button
                type="button"
                :disabled="busy"
                class="shrink-0 rounded-full bg-primary-container px-3 py-1.5 text-xs font-medium text-on-primary-container disabled:opacity-50"
                @click="restore('tag', tag.id)"
              >
                恢复
              </button>
            </div>
          </div>
        </section>
      </template>
    </template>
  </div>
</template>
