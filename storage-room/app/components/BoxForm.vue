<script setup lang="ts">
import type { Box } from '~/types'

const props = defineProps<{ box?: Box | null }>()
const emit = defineEmits<{ saved: [box: Box]; deleted: [] }>()

const api = useApi()
const toast = useToast()
const router = useRouter()
const { ensure } = useIdentity()

const COLORS = ['#6750a4', '#625b71', '#7d5260', '#b3261e', '#386a20', '#00629d']

const name = ref(props.box?.name ?? '')
const position = ref(props.box?.position ?? '')
const color = ref<string | null>(props.box?.color ?? null)
const saving = ref(false)
const error = ref('')
const confirmOpen = ref(false)

function pickColor(value: string) {
  color.value = color.value === value ? null : value
}

async function submit() {
  if (!ensure()) return
  if (!name.value.trim()) {
    error.value = '请填写盒子名称'
    return
  }

  saving.value = true
  error.value = ''
  try {
    const body = {
      name: name.value.trim(),
      position: position.value.trim() || null,
      color: color.value,
    }
    const saved = props.box
      ? await api<Box>(`/api/boxes/${props.box.id}`, { method: 'PATCH', body })
      : await api<Box>('/api/boxes', { method: 'POST', body })

    toast.show(props.box ? '已保存' : '已创建')
    emit('saved', saved)
    if (props.box) router.back()
    else navigateTo(saved ? `/box/${saved.id}` : '/manage')
  } catch (err: any) {
    error.value = err?.data?.statusMessage || err?.message || '保存失败'
  } finally {
    saving.value = false
  }
}

async function remove() {
  const target = props.box
  if (!target) return
  confirmOpen.value = false
  try {
    await api(`/api/boxes/${target.id}`, { method: 'DELETE' })
    toast.show('盒子已移到回收站')
    emit('deleted')
    navigateTo('/manage')
  } catch (err: any) {
    toast.show(err?.data?.statusMessage || '删除失败')
  }
}
</script>

<template>
  <div class="space-y-4 px-4 pt-4">
    <label class="block">
      <span class="text-xs text-on-surface-variant">盒子名称</span>
      <input
        v-model="name"
        maxlength="40"
        placeholder="如：1号工具盒"
        class="mt-1 w-full rounded-2xl bg-surface-container px-3 py-2.5 text-base text-on-surface outline-none placeholder:text-outline-variant focus:ring-2 focus:ring-primary"
      />
    </label>

    <label class="block">
      <span class="text-xs text-on-surface-variant">货架位置（可选）</span>
      <input
        v-model="position"
        maxlength="60"
        placeholder="如：2号货架第3层左起第2个"
        class="mt-1 w-full rounded-2xl bg-surface-container px-3 py-2.5 text-base text-on-surface outline-none placeholder:text-outline-variant focus:ring-2 focus:ring-primary"
      />
    </label>

    <div>
      <span class="text-xs text-on-surface-variant">颜色标记（可选）</span>
      <div class="mt-2 flex flex-wrap gap-2.5">
        <button
          v-for="value in COLORS"
          :key="value"
          type="button"
          class="h-8 w-8 rounded-full border-2 active:scale-95"
          :class="color === value ? 'border-on-surface' : 'border-transparent'"
          :style="{ backgroundColor: value }"
          :aria-label="`选择颜色 ${value}`"
          @click="pickColor(value)"
        />
      </div>
    </div>

    <p v-if="error" class="px-1 text-xs text-error">{{ error }}</p>

    <button
      type="button"
      :disabled="saving"
      class="w-full rounded-2xl bg-primary py-3 text-base font-medium text-on-primary active:scale-[0.99] disabled:opacity-60"
      @click="submit"
    >
      {{ saving ? '保存中…' : box ? '保存修改' : '创建储物盒' }}
    </button>

    <button
      v-if="box"
      type="button"
      class="w-full rounded-2xl py-2.5 text-sm text-error active:bg-error-container"
      @click="confirmOpen = true"
    >
      删除这个储物盒
    </button>

    <ConfirmDialog
      :open="confirmOpen"
      title="删除这个储物盒？"
      :message="`盒子会移到回收站，30 天内可恢复。盒内 ${box?.itemCount ?? 0} 件物品不会被删除，会变成未入盒物品。`"
      confirm-text="删除"
      danger
      @cancel="confirmOpen = false"
      @confirm="remove"
    />
  </div>
</template>
