import { useDb } from '../../utils/db'
import { attachBoxes, attachTags, mapBox, type BoxRow, type ItemRow } from '../../utils/shape'
import { requireId } from '../../utils/validate'

export default defineEventHandler((event) => {
  const id = requireId(getRouterParam(event, 'id'), '盒子编号')
  const db = useDb()

  const row = db.prepare('SELECT * FROM box WHERE id = ? AND deleted_at IS NULL').get(id) as unknown as
    | BoxRow
    | undefined
  if (!row) throw createError({ statusCode: 404, statusMessage: '储物盒不存在或已删除' })

  const itemRows = db
    .prepare('SELECT * FROM item WHERE box_id = ? AND deleted_at IS NULL ORDER BY updated_at DESC')
    .all(id) as unknown as ItemRow[]

  const items = attachBoxes(db, attachTags(db, itemRows))

  return {
    box: mapBox(row, { itemCount: itemRows.length, photoPath: itemRows.find((item) => item.photo_path)?.photo_path ?? null }),
    items,
  }
})
