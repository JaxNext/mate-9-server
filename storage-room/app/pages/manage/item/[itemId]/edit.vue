<script setup lang="ts">
import type { Item } from '~/types'

const route = useRoute()
const item = ref<Item | null>(null)
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    item.value = await $fetch<Item>(`/api/items/${route.params.itemId}`)
  } catch (err: any) {
    error.value = err?.data?.statusMessage || '物品不存在或已删除'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="mx-auto min-h-dvh w-full max-w-md pb-8">
    <AppBar title="编辑物品" back />

    <p v-if="loading" class="px-4 py-10 text-center text-sm text-on-surface-variant">加载中…</p>
    <p v-else-if="error" class="px-4 py-10 text-center text-sm text-on-surface">{{ error }}</p>
    <ItemForm v-else-if="item" :item="item" />
  </div>
</template>
