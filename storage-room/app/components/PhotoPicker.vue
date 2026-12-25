<script setup lang="ts">
const props = defineProps<{ modelValue: string | null }>()
const emit = defineEmits<{ 'update:modelValue': [value: string | null] }>()

const api = useApi()
const toast = useToast()
const inputEl = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const error = ref('')

function pick() {
  inputEl.value?.click()
}

async function onChange(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  target.value = ''
  if (!file) return

  uploading.value = true
  error.value = ''
  try {
    const { blob, width, height } = await compressImage(file)
    const res = await api<{ path: string }>('/api/uploads', {
      method: 'POST',
      headers: { 'content-type': 'image/jpeg' },
      body: blob,
    })
    emit('update:modelValue', res.path)
    toast.show(`已压缩并上传 ${width}×${height}`)
  } catch (err: any) {
    error.value = err?.data?.statusMessage || err?.message || '上传失败'
  } finally {
    uploading.value = false
  }
}
</script>

<template>
  <div>
    <div class="flex items-start gap-3">
      <button
        type="button"
        class="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-outline-variant bg-surface-container text-on-surface-variant active:bg-surface-container-high"
        @click="pick"
      >
        <img v-if="props.modelValue" :src="props.modelValue" alt="物品照片" class="h-full w-full object-cover" />
        <svg
          v-else
          viewBox="0 0 24 24"
          class="h-7 w-7"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1-1.6h6.6l1 1.6h1.2A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5v-8Z" />
          <circle cx="12" cy="12.5" r="3.2" />
        </svg>
        <span v-if="uploading" class="absolute inset-0 flex items-center justify-center bg-scrim/50 text-xs text-white">
          处理中…
        </span>
      </button>

      <div class="min-w-0 flex-1 pt-1">
        <p class="text-sm text-on-surface">物品照片</p>
        <p class="mt-1 text-xs leading-relaxed text-on-surface-variant">
          拍照或从相册选择，会自动压缩后上传。
        </p>
        <div class="mt-2 flex gap-2">
          <button
            type="button"
            class="rounded-full bg-primary-container px-3 py-1.5 text-xs font-medium text-on-primary-container active:scale-95"
            @click="pick"
          >
            {{ props.modelValue ? '换一张' : '选择照片' }}
          </button>
          <button
            v-if="props.modelValue"
            type="button"
            class="rounded-full px-3 py-1.5 text-xs font-medium text-error active:bg-error-container"
            @click="emit('update:modelValue', null)"
          >
            移除
          </button>
        </div>
        <p v-if="error" class="mt-2 text-xs text-error">{{ error }}</p>
      </div>
    </div>

    <input ref="inputEl" type="file" accept="image/*" class="hidden" @change="onChange" />
  </div>
</template>
