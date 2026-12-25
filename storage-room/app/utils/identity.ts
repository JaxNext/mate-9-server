export const IDENTITY_KEY = 'storage-room.member'

export function readMemberName(): string {
  if (typeof window === 'undefined') return ''
  return (window.localStorage.getItem(IDENTITY_KEY) || '').trim()
}

export function writeMemberName(name: string) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(IDENTITY_KEY, name.trim())
}

export function clearMemberName() {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(IDENTITY_KEY)
}
