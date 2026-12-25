import { readMemberName } from '~/utils/identity'

/** 写操作统一带上本机名字；读接口忽略该头。 */
export function useApi() {
  return $fetch.create({
    onRequest({ options }) {
      const name = readMemberName()
      if (!name) return
      const headers = new Headers(options.headers as HeadersInit | undefined)
      headers.set('x-member-name', encodeURIComponent(name))
      options.headers = headers
    },
  })
}
