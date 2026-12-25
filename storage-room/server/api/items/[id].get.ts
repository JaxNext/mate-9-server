import { useDb } from '../../utils/db'
import { attachBoxes, attachTags, type ItemRow } from '../../utils/shape'
import { requireId } from '../../utils/validate'

export default defineEventHandler((event) => {
  const id = requireId(getRouterParam(event, 'id'), '物品编号')
  const db = useDb()

  const row = db.prepare('SELECT * FROM item WHERE id = ? AND deleted_at IS NULL').get(id) as unknown as
    | ItemRow
    | undefined
  if (!row) throw createError({ statusCode: 404, statusMessage: '物品不存在或已删除' })

  const [item] = attachBoxes(db, attachTags(db, [row]))
  return item
})
