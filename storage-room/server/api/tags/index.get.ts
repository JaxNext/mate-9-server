import { useDb } from '../../utils/db'

export default defineEventHandler(() => {
  const db = useDb()
  const tags = db
    .prepare(
      `SELECT t.id, t.name,
              (SELECT COUNT(*) FROM item_tag it JOIN item i ON i.id = it.item_id
               WHERE it.tag_id = t.id AND i.deleted_at IS NULL) AS count
       FROM tag t
       WHERE t.deleted_at IS NULL
       ORDER BY t.name COLLATE NOCASE`,
    )
    .all() as Array<{ id: number; name: string; count: number }>

  return tags.map((tag) => ({ id: tag.id, name: tag.name, count: Number(tag.count) }))
})
