import { purgeExpired } from '../utils/cleanup'

/**
 * 服务启动时跑一次清理，之后每 6 小时一次（软删除满 30 天的记录彻底清除）。
 * 不依赖外部 cron，pm2 常驻即可。
 */
export default defineNitroPlugin(() => {
  function run() {
    try {
      const result = purgeExpired()
      if (result.items || result.boxes || result.tags) {
        console.log(`[cleanup] 彻底清除 items=${result.items} boxes=${result.boxes} tags=${result.tags}`)
      }
    } catch (error) {
      console.error('[cleanup] 失败', error)
    }
  }

  run()
  const timer = setInterval(run, 6 * 60 * 60 * 1000)
  timer.unref?.()
})
