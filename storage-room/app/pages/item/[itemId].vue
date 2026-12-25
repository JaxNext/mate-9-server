<script setup lang="ts">
const route = useRoute()
const itemId = computed(() => Number(route.params.itemId))
</script>

<template>
  <div class="mx-auto min-h-dvh w-full max-w-md">
    <AppBar title="物品详情" back>
      <template #actions>
        <NuxtLink to="/" aria-label="回到首页" class="px-2 text-xs text-primary">首页</NuxtLink>
      </template>
    </AppBar>
    <ItemDetailView :item-id="itemId" />
  </div>
</template>
