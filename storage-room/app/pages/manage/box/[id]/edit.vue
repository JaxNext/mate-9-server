<script setup lang="ts">
import type { Box } from '~/types'

const route = useRoute()
const box = ref<Box | null>(null)
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    const res = await $fetch<{ box: Box }>(`/api/boxes/${route.params.id}`)
    box.value = res.box
  } catch (err: any) {
    error.value = err?.data?.statusMessage || '储物盒不存在或已删除'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="mx-auto min-h-dvh w-full max-w-md pb-8">
    <AppBar title="编辑储物盒" back />

    <p v-if="loading" class="px-4 py-10 text-center text-sm text-on-surface-variant">加载中…</p>
    <p v-else-if="error" class="px-4 py-10 text-center text-sm text-on-surface">{{ error }}</p>
    <BoxForm v-else-if="box" :box="box" />
  </div>
</template>
