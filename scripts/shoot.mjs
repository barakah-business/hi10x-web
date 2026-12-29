import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

const baseUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000'

await mkdir('shots', { recursive: true })

const browser = await chromium.launch()

const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await desktop.goto(baseUrl, { waitUntil: 'networkidle' })
await desktop.waitForTimeout(3200)
await desktop.screenshot({ path: 'shots/desktop-hero.png' })
await desktop.waitForTimeout(4500)
await desktop.screenshot({ path: 'shots/desktop-match.png' })
await desktop.close()

const mobile = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
})
await mobile.goto(baseUrl, { waitUntil: 'networkidle' })
await mobile.waitForTimeout(3200)
await mobile.screenshot({ path: 'shots/mobile-hero.png' })
await mobile.close()

const reduced = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await reduced.emulateMedia({ reducedMotion: 'reduce' })
await reduced.goto(baseUrl, { waitUntil: 'networkidle' })
await reduced.waitForTimeout(1200)
await reduced.screenshot({ path: 'shots/desktop-reduced.png' })
await reduced.close()

await browser.close()
console.log('Screenshots written to shots/')
