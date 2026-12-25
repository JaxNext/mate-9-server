import { setResponseStatus } from 'h3'
import { useDb } from '../../utils/db'
import { requireMemberName } from '../../utils/auth'
import { findOrCreateTag } from '../../utils/tags'
import { normalizeName } from '../../utils/validate'

export default defineEventHandler(async (event) => {
  requireMemberName(event)
  const body = (await readBody(event)) as Record<string, unknown> | null
  const name = normalizeName(body?.name, '标签名', 20)

  const result = findOrCreateTag(useDb(), name)
  if (result.created) setResponseStatus(event, 201)
  return { id: result.id, name: result.name, created: result.created }
})
