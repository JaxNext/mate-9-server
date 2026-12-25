import { ref } from 'vue'

const THEME_KEY = 'storage-room.theme'

const theme = ref<'light' | 'dark'>('light')

export function useTheme() {
  function apply(value: 'light' | 'dark') {
    theme.value = value
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = value
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(THEME_KEY, value)
    }
  }

  function init() {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(THEME_KEY) : null
    if (saved === 'light' || saved === 'dark') {
      apply(saved)
    } else {
      const prefersDark =
        typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
      apply(prefersDark ? 'dark' : 'light')
    }
  }

  function toggle() {
    apply(theme.value === 'dark' ? 'light' : 'dark')
  }

  return { theme, apply, init, toggle }
}
