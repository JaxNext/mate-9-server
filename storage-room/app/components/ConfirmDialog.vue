<script setup lang="ts">
withDefaults(
  defineProps<{
    open: boolean
    title: string
    message?: string
    confirmText?: string
    cancelText?: string
    danger?: boolean
  }>(),
  { message: '', confirmText: '确定', cancelText: '取消', danger: false },
)

const emit = defineEmits<{ confirm: []; cancel: [] }>()
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-scrim/40 px-8"
      role="alertdialog"
      aria-modal="true"
      @click.self="emit('cancel')"
    >
      <div class="w-full max-w-sm rounded-3xl bg-surface-container-high p-5">
        <p class="text-base font-medium text-on-surface">{{ title }}</p>
        <p v-if="message" class="mt-2 text-sm leading-relaxed text-on-surface-variant">{{ message }}</p>
        <div class="mt-5 flex justify-end gap-2">
          <button
            type="button"
            class="rounded-full px-4 py-2 text-sm font-medium text-primary active:bg-primary-container"
            @click="emit('cancel')"
          >
            {{ cancelText }}
          </button>
          <button
            type="button"
            class="rounded-full px-4 py-2 text-sm font-medium"
            :class="danger ? 'bg-error text-on-error' : 'bg-primary text-on-primary'"
            @click="emit('confirm')"
          >
            {{ confirmText }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
