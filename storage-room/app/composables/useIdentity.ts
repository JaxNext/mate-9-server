import { IDENTITY_KEY, readMemberName, writeMemberName } from '~/utils/identity'

export function useIdentity() {
  const memberName = useState<string>('sr-member-name', readMemberName)
  const sheetOpen = useState<boolean>('sr-identity-sheet', () => false)

  function setName(name: string) {
    const value = name.trim()
    memberName.value = value
    writeMemberName(value)
  }

  function clear() {
    memberName.value = ''
    window.localStorage.removeItem(IDENTITY_KEY)
  }

  /** 写操作前调用：没身份就弹出输入框并返回 false。 */
  function ensure(): boolean {
    if (memberName.value) return true
    sheetOpen.value = true
    return false
  }

  return { memberName, sheetOpen, setName, clear, ensure }
}
