import { ref } from 'vue'

// SPA 模式，无跨请求状态问题，用模块级 ref 即可（不能在模块顶层调 useState）。
const toastText = ref('')
const toastOpen = ref(false)
let timer: ReturnType<typeof setTimeout> | null = null

export function useToast() {
  function show(text: string, duration = 2000) {
    toastText.value = text
    toastOpen.value = true
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      toastOpen.value = false
    }, duration)
  }

  return { toastText, toastOpen, show }
}
