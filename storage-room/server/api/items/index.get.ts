import { useDb } from '../../utils/db'
import { attachBoxes, attachTags, type ItemRow } from '../../utils/shape'
import { normalizeId } from '../../utils/validate'

export default defineEventHandler((event) => {
  const query = getQuery(event)
  const db = useDb()

  const where: string[] = ['i.deleted_at IS NULL']
  const params: Array<string | number> = []

  if (query.boxId !== undefined && query.boxId !== '') {
    const boxId = normalizeId(query.boxId)
    if (boxId === null) throw createError({ statusCode: 400, statusMessage: '盒子编号不正确' })
    where.push('i.box_id = ?')
    params.push(boxId)
  }

  if (query.unboxed === '1') where.push('i.box_id IS NULL')

  const q = String(query.q ?? '').trim()
  if (q) {
    where.push(
      `(i.name LIKE ?
        OR EXISTS (SELECT 1 FROM item_tag it JOIN tag t ON t.id = it.tag_id
                   WHERE it.item_id = i.id AND t.name LIKE ?))`,
    )
    params.push(`%${q}%`, `%${q}%`)
  }

  const tagId = normalizeId(query.tag)
  if (tagId !== null) {
    where.push('EXISTS (SELECT 1 FROM item_tag it WHERE it.item_id = i.id AND it.tag_id = ?)')
    params.push(tagId)
  }

  const limit = Math.min(Math.max(Number(query.limit) || 200, 1), 500)
  const rows = db
    .prepare(`SELECT i.* FROM item i WHERE ${where.join(' AND ')} ORDER BY i.updated_at DESC LIMIT ${limit}`)
    .all(...params) as unknown as ItemRow[]

  return { items: attachBoxes(db, attachTags(db, rows)) }
})
