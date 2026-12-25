<script setup lang="ts">
const { toastText, toastOpen } = useToast()
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="toastOpen"
        class="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-6"
        role="status"
      >
        <span class="rounded-full bg-inverse-surface px-4 py-2 text-sm text-inverse-on-surface shadow-lg">
          {{ toastText }}
        </span>
      </div>
    </Transition>
  </Teleport>
</template>
