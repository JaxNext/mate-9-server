<script setup lang="ts">
import type { Tag } from '~/types'

const props = defineProps<{ modelValue: string[]; suggestions: Tag[] }>()
const emit = defineEmits<{ 'update:modelValue': [value: string[]] }>()

const draft = ref('')

const available = computed(() =>
  props.suggestions.filter((tag) => !props.modelValue.includes(tag.name)).slice(0, 12),
)

function add(name: string) {
  const value = name.trim().slice(0, 20)
  if (!value) return
  if (props.modelValue.includes(value)) {
    draft.value = ''
    return
  }
  if (props.modelValue.length >= 12) return
  emit('update:modelValue', [...props.modelValue, value])
  draft.value = ''
}

function remove(name: string) {
  emit(
    'update:modelValue',
    props.modelValue.filter((tag) => tag !== name),
  )
}
</script>

<template>
  <div>
    <div class="flex gap-2">
      <input
        v-model="draft"
        maxlength="20"
        placeholder="输入标签后点添加"
        class="min-w-0 flex-1 rounded-2xl bg-surface-container px-3 py-2.5 text-sm text-on-surface outline-none placeholder:text-outline-variant focus:ring-2 focus:ring-primary"
        @keyup.enter="add(draft)"
      />
      <button
        type="button"
        class="shrink-0 rounded-2xl bg-primary-container px-3 text-sm font-medium text-on-primary-container active:scale-95"
        @click="add(draft)"
      >
        添加
      </button>
    </div>

    <div v-if="modelValue.length" class="mt-2 flex flex-wrap gap-1.5">
      <span
        v-for="name in modelValue"
        :key="name"
        class="flex items-center gap-1 rounded-full bg-secondary-container px-2.5 py-1 text-xs text-on-secondary-container"
      >
        {{ name }}
        <button type="button" aria-label="移除标签" class="text-on-secondary-container/70" @click="remove(name)">
          <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </span>
    </div>

    <div v-if="available.length" class="mt-2 flex flex-wrap gap-1.5">
      <button
        v-for="tag in available"
        :key="tag.id"
        type="button"
        class="rounded-full border border-outline-variant px-2.5 py-1 text-xs text-on-surface-variant active:bg-surface-container"
        @click="add(tag.name)"
      >
        + {{ tag.name }}
      </button>
    </div>
  </div>
</template>
