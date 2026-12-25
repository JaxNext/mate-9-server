<script setup lang="ts">
import type { Box, Item, Tag } from '~/types'

const props = defineProps<{ item?: Item | null; defaultBoxId?: number | null }>()
const emit = defineEmits<{ saved: [item: Item] }>()

const api = useApi()
const router = useRouter()
const toast = useToast()
const { ensure } = useIdentity()

const boxes = ref<Box[]>([])
const tags = ref<Tag[]>([])
const loading = ref(true)
const saving = ref(false)
const error = ref('')

const name = ref('')
const quantity = ref(1)
const photoPath = ref<string | null>(null)
const boxId = ref<number | null>(null)
const location = ref('')
const notes = ref('')
const tagNames = ref<string[]>([])

onMounted(async () => {
  const [boxRes, tagRes] = await Promise.all([
    $fetch<{ boxes: Box[] }>('/api/boxes').catch(() => ({ boxes: [] as Box[] })),
    $fetch<Tag[]>('/api/tags').catch(() => [] as Tag[]),
  ])
  boxes.value = boxRes.boxes
  tags.value = tagRes

  if (props.item) {
    name.value = props.item.name
    quantity.value = props.item.quantity
    photoPath.value = props.item.photoPath
    boxId.value = props.item.boxId
    location.value = props.item.location ?? ''
    notes.value = props.item.notes ?? ''
    tagNames.value = props.item.tags.map((tag) => tag.name)
  } else {
    boxId.value = props.defaultBoxId ?? null
  }

  loading.value = false
})

const isUnboxed = computed(() => boxId.value === null)

function bump(delta: number) {
  const next = quantity.value + delta
  if (next < 0) return
  quantity.value = next
}

async function submit() {
  if (!ensure()) return

  if (!name.value.trim()) {
    error.value = '请填写物品名称'
    return
  }
  if (isUnboxed.value && !location.value.trim()) {
    error.value = '不入盒的物品请填写存放位置'
    return
  }

  saving.value = true
  error.value = ''
  try {
    const body = {
      name: name.value.trim(),
      quantity: quantity.value,
      photoPath: photoPath.value,
      boxId: boxId.value,
      location: location.value.trim() || null,
      notes: notes.value.trim() || null,
      tags: tagNames.value,
    }
    const saved = props.item
      ? await api<Item>(`/api/items/${props.item.id}`, { method: 'PATCH', body })
      : await api<Item>('/api/items', { method: 'POST', body })

    toast.show(props.item ? '已保存' : '已新增')
    emit('saved', saved)
    router.back()
  } catch (err: any) {
    error.value = err?.data?.statusMessage || err?.message || '保存失败'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div v-if="!loading" class="space-y-5 px-4 pt-4">
    <section class="rounded-2xl bg-surface-container-low p-3">
      <PhotoPicker v-model="photoPath" />
    </section>

    <section class="space-y-3">
      <label class="block">
        <span class="text-xs text-on-surface-variant">名称</span>
        <input
          v-model="name"
          maxlength="40"
          placeholder="如：十字螺丝刀"
          class="mt-1 w-full rounded-2xl bg-surface-container px-3 py-2.5 text-base text-on-surface outline-none placeholder:text-outline-variant focus:ring-2 focus:ring-primary"
        />
      </label>

      <label class="block">
        <span class="text-xs text-on-surface-variant">存放方式</span>
        <select
          v-model="boxId"
          class="mt-1 w-full rounded-2xl bg-surface-container px-3 py-2.5 text-base text-on-surface outline-none focus:ring-2 focus:ring-primary"
        >
          <option :value="null">不入盒（大件 / 散件）</option>
          <option v-for="box in boxes" :key="box.id" :value="box.id">{{ box.name }}</option>
        </select>
      </label>

      <label class="block">
        <span class="text-xs text-on-surface-variant">
          位置{{ isUnboxed ? '（必填）' : '（可选，留空则跟随盒子位置）' }}
        </span>
        <input
          v-model="location"
          maxlength="80"
          :placeholder="isUnboxed ? '如：阳台左侧墙角' : '如：2号货架第3层'"
          class="mt-1 w-full rounded-2xl bg-surface-container px-3 py-2.5 text-base text-on-surface outline-none placeholder:text-outline-variant focus:ring-2 focus:ring-primary"
        />
      </label>

      <div>
        <span class="text-xs text-on-surface-variant">数量</span>
        <div class="mt-1 flex items-center gap-3 rounded-2xl bg-surface-container px-3 py-1.5">
          <button
            type="button"
            aria-label="减少"
            class="flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-high text-on-surface active:scale-95"
            @click="bump(-1)"
          >
            −
          </button>
          <span class="min-w-8 text-center text-base font-medium text-on-surface">{{ quantity }}</span>
          <button
            type="button"
            aria-label="增加"
            class="flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-high text-on-surface active:scale-95"
            @click="bump(1)"
          >
            +
          </button>
        </div>
      </div>

      <div>
        <span class="text-xs text-on-surface-variant">标签</span>
        <div class="mt-1">
          <TagInput v-model="tagNames" :suggestions="tags" />
        </div>
      </div>

      <label class="block">
        <span class="text-xs text-on-surface-variant">备注</span>
        <textarea
          v-model="notes"
          rows="3"
          maxlength="1000"
          placeholder="如：借给邻居一把，剩 2 把"
          class="mt-1 w-full resize-none rounded-2xl bg-surface-container px-3 py-2.5 text-sm text-on-surface outline-none placeholder:text-outline-variant focus:ring-2 focus:ring-primary"
        />
      </label>
    </section>

    <p v-if="error" class="px-1 text-xs text-error">{{ error }}</p>

    <button
      type="button"
      :disabled="saving"
      class="w-full rounded-2xl bg-primary py-3 text-base font-medium text-on-primary active:scale-[0.99] disabled:opacity-60"
      @click="submit"
    >
      {{ saving ? '保存中…' : item ? '保存修改' : '保存物品' }}
    </button>
  </div>

  <p v-else class="px-4 py-10 text-center text-sm text-on-surface-variant">加载中…</p>
</template>
