import { setResponseStatus } from 'h3'
import { useDb } from '../../utils/db'
import { requireMemberName } from '../../utils/auth'
import { mapBox, type BoxRow } from '../../utils/shape'
import { normalizeName, normalizeText } from '../../utils/validate'

export default defineEventHandler(async (event) => {
  const member = requireMemberName(event)
  const body = (await readBody(event)) as Record<string, unknown> | null

  const name = normalizeName(body?.name, '盒子名称')
  const position = normalizeText(body?.position, 60)
  const color = normalizeText(body?.color, 20)

  const db = useDb()
  const result = db
    .prepare('INSERT INTO box (name, position, color, created_by) VALUES (?, ?, ?, ?)')
    .run(name, position, color, member)

  const row = db.prepare('SELECT * FROM box WHERE id = ?').get(Number(result.lastInsertRowid)) as unknown as BoxRow

  setResponseStatus(event, 201)
  return mapBox(row)
})
