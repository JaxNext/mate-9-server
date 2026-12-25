<script setup lang="ts">
import type { Tag } from '~/types'

const props = defineProps<{ open: boolean; tag?: Tag | null }>()
const emit = defineEmits<{ close: []; changed: [] }>()

const api = useApi()
const toast = useToast()
const name = ref('')
const saving = ref(false)
const error = ref('')

watch(
  () => [props.open, props.tag] as const,
  () => {
    if (!props.open) return
    name.value = props.tag?.name ?? ''
    error.value = ''
  },
)

async function submit() {
  const value = name.value.trim()
  if (!value) {
    error.value = '请填写标签名'
    return
  }
  saving.value = true
  error.value = ''
  try {
    if (props.tag) {
      await api(`/api/tags/${props.tag.id}`, { method: 'PATCH', body: { name: value } })
    } else {
      await api('/api/tags', { method: 'POST', body: { name: value } })
    }
    toast.show('已保存')
    emit('changed')
    emit('close')
  } catch (err: any) {
    error.value = err?.data?.statusMessage || err?.message || '保存失败'
  } finally {
    saving.value = false
  }
}

async function remove() {
  const target = props.tag
  if (!target) return
  if (!window.confirm(`删除标签「${target.name}」？物品本身不会被删除，30 天内可在回收站恢复。`)) return
  try {
    await api(`/api/tags/${target.id}`, { method: 'DELETE' })
    toast.show('标签已移到回收站')
    emit('changed')
    emit('close')
  } catch (err: any) {
    toast.show(err?.data?.statusMessage || '删除失败')
  }
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50 flex items-end justify-center bg-scrim/40" @click.self="emit('close')">
      <div class="w-full max-w-md rounded-t-3xl bg-surface-container-low px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div class="mx-auto h-1 w-10 rounded-full bg-surface-container-highest"></div>

        <p class="pt-3 text-center text-sm font-medium text-on-surface">
          {{ tag ? '修改标签' : '新建标签' }}
        </p>

        <input
          v-model="name"
          maxlength="20"
          placeholder="标签名，如：木工"
          class="mt-3 w-full rounded-2xl bg-surface-container px-4 py-3 text-base text-on-surface outline-none placeholder:text-outline-variant focus:ring-2 focus:ring-primary"
          @keyup.enter="submit"
        />
        <p v-if="error" class="mt-2 px-1 text-xs text-error">{{ error }}</p>

        <button
          type="button"
          :disabled="saving"
          class="mt-3 w-full rounded-2xl bg-primary py-3 text-base font-medium text-on-primary active:scale-[0.99] disabled:opacity-60"
          @click="submit"
        >
          {{ saving ? '保存中…' : '保存' }}
        </button>

        <button
          v-if="tag"
          type="button"
          class="mt-1 w-full rounded-2xl py-2.5 text-sm text-error active:bg-error-container"
          @click="remove"
        >
          删除标签
        </button>

        <button
          type="button"
          class="w-full rounded-2xl py-2.5 text-sm text-on-surface-variant active:bg-surface-container"
          @click="emit('close')"
        >
          取消
        </button>
      </div>
    </div>
  </Teleport>
</template>
