<script setup lang="ts">
const route = useRoute()
const TAB_PATHS = ['/', '/manage', '/settings', '/items']
const showTabs = computed(() => TAB_PATHS.includes(route.path))
const { init: initTheme } = useTheme()
onMounted(initTheme)
</script>

<template>
  <NuxtPage />
  <TabBar v-if="showTabs" />
  <IdentitySheet />
  <ToastHost />
</template>
