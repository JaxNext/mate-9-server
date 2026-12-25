import type { DatabaseSync } from 'node:sqlite'
import type { TagRow } from './shape'

/** 按名字找标签（含已软删除的）；不存在则新建。软删除的同名标签会被恢复。 */
export function findOrCreateTag(db: DatabaseSync, name: string): { id: number; name: string; created: boolean } {
  const existing = db
    .prepare('SELECT id, name, deleted_at FROM tag WHERE name = ? COLLATE NOCASE')
    .get(name) as unknown as Pick<TagRow, 'id' | 'name' | 'deleted_at'> | undefined

  if (existing) {
    if (existing.deleted_at) {
      db.prepare("UPDATE tag SET deleted_at = NULL WHERE id = ?").run(existing.id)
    }
    return { id: existing.id, name: existing.name, created: false }
  }

  const result = db.prepare('INSERT INTO tag (name) VALUES (?)').run(name)
  return { id: Number(result.lastInsertRowid), name, created: true }
}

/** 覆盖式设置物品标签：先清空旧关联，再按名字逐个关联。 */
export function setItemTags(db: DatabaseSync, itemId: number, names: string[]) {
  db.prepare('DELETE FROM item_tag WHERE item_id = ?').run(itemId)
  for (const name of names) {
    const tag = findOrCreateTag(db, name)
    db.prepare('INSERT OR IGNORE INTO item_tag (item_id, tag_id) VALUES (?, ?)').run(itemId, tag.id)
  }
}
