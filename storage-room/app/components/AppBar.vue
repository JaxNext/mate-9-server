<script setup lang="ts">
const props = defineProps<{ title: string; back?: boolean; to?: string }>()
const router = useRouter()

function go() {
  if (props.to) navigateTo(props.to)
  else router.back()
}
</script>

<template>
  <header class="sticky top-0 z-20 border-b border-outline-variant/70 bg-background/92 backdrop-blur">
    <div class="mx-auto flex h-14 w-full max-w-md items-center gap-1 px-1.5">
      <button
        v-if="back"
        type="button"
        aria-label="返回"
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-on-surface active:bg-surface-container"
        @click="go"
      >
        <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </button>
      <h1 class="min-w-0 truncate text-base font-medium text-on-surface" :class="back ? '' : 'px-2'">{{ title }}</h1>
      <div class="ml-auto flex shrink-0 items-center gap-1 pr-0.5">
        <slot name="actions" />
      </div>
    </div>
  </header>
</template>
