<script setup lang="ts">
const route = useRoute()
const defaultBoxId = computed(() => {
  const value = Number(route.query.boxId)
  return Number.isInteger(value) && value > 0 ? value : null
})
</script>

<template>
  <div class="mx-auto min-h-dvh w-full max-w-md pb-8">
    <AppBar title="新增物品" back />
    <ItemForm :default-box-id="defaultBoxId" />
  </div>
</template>
