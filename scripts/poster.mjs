import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

const baseUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000'
await mkdir('public/hero', { recursive: true })

const browser = await chromium.launch()

async function capture(viewport, path, isMobile = false) {
  const page = await browser.newPage({ viewport, isMobile, hasTouch: isMobile })
  await page.goto(baseUrl, { waitUntil: 'networkidle' })
  await page.waitForTimeout(3200)
  const client = await page.context().newCDPSession(page)
  const { data } = await client.send('Page.captureScreenshot', {
    format: 'webp',
    quality: 82,
    captureBeyondViewport: false,
    fromSurface: true,
  })
  const { writeFile } = await import('node:fs/promises')
  await writeFile(path, Buffer.from(data, 'base64'))
  await page.close()
  console.log(`wrote ${path}`)
}

await capture({ width: 1440, height: 900 }, 'public/hero/poster-desktop.webp')
await capture({ width: 390, height: 844 }, 'public/hero/poster-mobile.webp', true)

await browser.close()
