<script setup lang="ts">
/** NFC / 分享链接可能长这样：/box/:id/item/:itemId —— 统一收敛到 /item/:itemId */
const route = useRoute()
const itemId = computed(() => Number(route.params.itemId))

onMounted(() => {
  navigateTo(`/item/${itemId.value}`, { replace: true })
})
</script>

<template>
  <div class="mx-auto min-h-dvh w-full max-w-md px-4 py-10 text-center text-sm text-on-surface-variant">
    正在打开物品…
  </div>
</template>
