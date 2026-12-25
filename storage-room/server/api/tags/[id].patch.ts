import { useDb } from '../../utils/db'
import { requireMemberName } from '../../utils/auth'
import { normalizeName, requireId } from '../../utils/validate'
import type { TagRow } from '../../utils/shape'

export default defineEventHandler(async (event) => {
  requireMemberName(event)
  const id = requireId(getRouterParam(event, 'id'), '标签编号')
  const body = (await readBody(event)) as Record<string, unknown> | null
  const name = normalizeName(body?.name, '标签名', 20)

  const db = useDb()
  const row = db.prepare('SELECT * FROM tag WHERE id = ? AND deleted_at IS NULL').get(id) as unknown as
    | TagRow
    | undefined
  if (!row) throw createError({ statusCode: 404, statusMessage: '标签不存在或已删除' })

  const conflict = db
    .prepare('SELECT id FROM tag WHERE name = ? COLLATE NOCASE AND deleted_at IS NULL AND id <> ?')
    .get(name, id)
  if (conflict) throw createError({ statusCode: 400, statusMessage: '已有同名标签' })

  db.prepare('UPDATE tag SET name = ? WHERE id = ?').run(name, id)
  return { id, name }
})
