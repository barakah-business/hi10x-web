import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

const baseUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000'
await mkdir('shots/variants', { recursive: true })
const browser = await chromium.launch()

async function capture(page, name) {
  await page.screenshot({ path: `shots/variants/${name}.png` })
  console.log('shot', name)
}

const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
page.on('pageerror', (e) => errors.push(e.message))
await page.goto(`${baseUrl}/home-7`, { waitUntil: 'networkidle' })
await page.waitForTimeout(3200)
await capture(page, 'home-7-hero-1440')

const scrollToStory = async (s) => {
  await page.evaluate((story) => {
    window.scrollTo(0, story * 0.22 * window.innerHeight)
  }, s)
  await page.waitForTimeout(1800)
}

await scrollToStory(2.8) // wall close / caption (~tau 6)
await capture(page, 'home-7-wall-1440')
await scrollToStory(5.5) // brush becomes fan (~tau 9.4)
await capture(page, 'home-7-brush-1440')
await scrollToStory(10.8) // hourglass (~tau 15.5)
await capture(page, 'home-7-hourglass-1440')
await scrollToStory(12.5) // tube flyby + iris (~tau 17.5)
await capture(page, 'home-7-tube-1440')
await scrollToStory(18) // briefing panel
await capture(page, 'home-7-panel-1440')
await page.close()

const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
mobile.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
mobile.on('pageerror', (e) => errors.push(e.message))
await mobile.goto(`${baseUrl}/home-7`, { waitUntil: 'networkidle' })
await mobile.waitForTimeout(3200)
await capture(mobile, 'home-7-hero-390')
await mobile.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
await mobile.waitForTimeout(2000)
await capture(mobile, 'home-7-panel-390')
await mobile.close()

console.log(errors.length ? `ERRORS: ${errors.join(' | ')}` : 'no console/page errors')
await browser.close()
