<script setup lang="ts">
const { sheetOpen, memberName, setName, clear } = useIdentity()
const toast = useToast()
const draft = ref('')
const error = ref('')

watch(
  () => sheetOpen.value,
  (open) => {
    if (!open) return
    draft.value = memberName.value
    error.value = ''
  },
)

function save() {
  const value = draft.value.trim()
  if (!value) {
    error.value = '请输入你的名字'
    return
  }
  setName(value)
  sheetOpen.value = false
  toast.show(`已记录：${value}`)
}

function logout() {
  if (!window.confirm('清除本机身份？之后再修改内容需要重新输入名字。')) return
  clear()
  sheetOpen.value = false
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="sheetOpen"
      class="fixed inset-0 z-50 flex items-end justify-center bg-scrim/40"
      role="dialog"
      aria-modal="true"
      aria-label="输入名字"
      @click.self="sheetOpen = false"
    >
      <div class="w-full max-w-md rounded-t-3xl bg-surface-container-low px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div class="mx-auto h-1 w-10 rounded-full bg-surface-container-highest"></div>

        <p class="pt-3 text-center text-base font-medium text-on-surface">你叫什么名字？</p>
        <p class="pt-1 text-center text-xs text-on-surface-variant">用来记录是谁录入的，不需要密码，只存在本机浏览器</p>

        <input
          v-model="draft"
          maxlength="12"
          placeholder="输入你的名字"
          autofocus
          class="mt-4 w-full rounded-2xl bg-surface-container px-4 py-3 text-base text-on-surface outline-none placeholder:text-outline-variant focus:ring-2 focus:ring-primary"
          @keyup.enter="save"
        />
        <p v-if="error" class="mt-2 px-1 text-xs text-error">{{ error }}</p>

        <button
          type="button"
          class="mt-3 w-full rounded-2xl bg-primary py-3 text-base font-medium text-on-primary active:scale-[0.99]"
          @click="save"
        >
          就用这个名字
        </button>

        <button
          v-if="memberName"
          type="button"
          class="mt-1 w-full rounded-2xl py-3 text-sm text-error active:bg-error-container"
          @click="logout"
        >
          清除本机身份
        </button>

        <button
          type="button"
          class="mt-1 w-full rounded-2xl py-3 text-sm text-on-surface-variant active:bg-surface-container"
          @click="sheetOpen = false"
        >
          取消
        </button>
      </div>
    </div>
  </Teleport>
</template>
