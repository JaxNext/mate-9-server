<script setup lang="ts">
const route = useRoute()

const tabs = [
  { path: '/', label: '浏览', icon: 'box' },
  { path: '/manage', label: '管理', icon: 'edit' },
  { path: '/settings', label: '设置', icon: 'gear' },
]

const active = computed(() => {
  if (route.path === '/') return '/'
  if (route.path.startsWith('/manage')) return '/manage'
  if (route.path.startsWith('/settings')) return '/settings'
  return ''
})
</script>

<template>
  <nav
    class="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-md border-t border-outline-variant/80 bg-surface-container-low/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
  >
    <div class="grid grid-cols-3">
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.path"
        :to="tab.path"
        class="flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium"
        :class="active === tab.path ? 'text-primary' : 'text-on-surface-variant'"
      >
        <svg
          v-if="tab.icon === 'box'"
          viewBox="0 0 24 24"
          class="h-[22px] w-[22px]"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M3.5 8.5 12 4l8.5 4.5v7L12 20l-8.5-4.5v-7Z" />
          <path d="M3.5 8.5 12 13l8.5-4.5M12 13v7" />
        </svg>
        <svg
          v-else-if="tab.icon === 'edit'"
          viewBox="0 0 24 24"
          class="h-[22px] w-[22px]"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M4 20h4l10-10a2.8 2.8 0 0 0-4-4L4 16v4Z" />
          <path d="M14 6l4 4" />
        </svg>
        <svg
          v-else
          viewBox="0 0 24 24"
          class="h-[22px] w-[22px]"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z" />
        </svg>
        <span>{{ tab.label }}</span>
      </NuxtLink>
    </div>
  </nav>
</template>
