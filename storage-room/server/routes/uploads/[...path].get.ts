import { createReadStream, existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { contentTypeFor, uploadsDir } from '../../utils/storage'

const CACHE = 'public, max-age=31536000, immutable'

/** 静态托管 data/uploads 下的照片。 */
export default defineEventHandler((event) => {
  const raw = getRouterParam(event, 'path') || ''
  const safe = raw
    .split('/')
    .filter((part) => part && part !== '.' && part !== '..')
    .join('/')
  if (!safe) throw createError({ statusCode: 404, statusMessage: '文件不存在' })

  const file = join(uploadsDir(), safe)
  if (!existsSync(file)) throw createError({ statusCode: 404, statusMessage: '文件不存在' })

  const info = statSync(file)
  if (!info.isFile()) throw createError({ statusCode: 404, statusMessage: '文件不存在' })

  setHeader(event, 'content-type', contentTypeFor(file))
  setHeader(event, 'cache-control', CACHE)
  setHeader(event, 'content-length', String(info.size))
  return sendStream(event, createReadStream(file))
})
