import { limit } from './ratelimit'
/** Per-IP throttle for the hit counter: 100 hits per 10 minutes. */
export const allowHit = (ip: string, now = Date.now()) => limit(`hit:${ip}`, 100, 600, now)
/** Any UA containing "bot" (our test/verify browsers, crawlers) is never counted. */
export const isBotUA = (ua: string | null) => !ua || /bot|crawl|spider|headless|lighthouse/i.test(ua)
