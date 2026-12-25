import { useDb } from './db'
import { removePhotoFile } from './storage'

export const PURGE_AFTER_DAYS = 30

/**
 * 清理软删除超过 30 天的记录，并删除对应照片文件。
 * 返回清除数量，便于日志与手动触发排查。
 */
export function purgeExpired(): { items: number; boxes: number; tags: number } {
  const db = useDb()
  const cutoff = `datetime('now', '-${PURGE_AFTER_DAYS} days')`

  const expiredItems = db
    .prepare(`SELECT id, photo_path FROM item WHERE deleted_at IS NOT NULL AND deleted_at <= ${cutoff}`)
    .all() as Array<{ id: number; photo_path: string | null }>

  for (const item of expiredItems) {
    db.prepare('DELETE FROM item_tag WHERE item_id = ?').run(item.id)
    db.prepare('DELETE FROM item WHERE id = ?').run(item.id)
    removePhotoFile(item.photo_path)
  }

  const boxes = Number(
    (db.prepare(`DELETE FROM box WHERE deleted_at IS NOT NULL AND deleted_at <= ${cutoff}`).run() as { changes: number })
      .changes,
  )
  const tags = Number(
    (db.prepare(`DELETE FROM tag WHERE deleted_at IS NOT NULL AND deleted_at <= ${cutoff}`).run() as { changes: number })
      .changes,
  )

  return { items: expiredItems.length, boxes, tags }
}
