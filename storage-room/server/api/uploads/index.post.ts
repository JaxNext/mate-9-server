import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setResponseStatus } from 'h3'
import { requireMemberName } from '../../utils/auth'
import { uploadsDir } from '../../utils/storage'

const MAX_BYTES = 5 * 1024 * 1024
const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

/** 接收前端压缩后的图片二进制（Content-Type: image/jpeg 等），落盘后返回相对路径。 */
export default defineEventHandler(async (event) => {
  requireMemberName(event)

  const contentType = (getHeader(event, 'content-type') || '').split(';')[0].trim().toLowerCase()
  const ext = EXT[contentType]
  if (!ext) throw createError({ statusCode: 415, statusMessage: '只支持 JPG / PNG / WebP 图片' })

  const buffer = await readRawBody(event, false)
  if (!buffer || buffer.length === 0) throw createError({ statusCode: 400, statusMessage: '图片内容为空' })
  if (buffer.length > MAX_BYTES) throw createError({ statusCode: 413, statusMessage: '图片不能超过 5MB' })

  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`
  writeFileSync(join(uploadsDir(), name), buffer)

  setResponseStatus(event, 201)
  return { path: `/uploads/${name}` }
})
