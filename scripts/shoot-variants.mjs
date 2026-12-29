import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

const baseUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000'
const routes = ['/', '/home-options', '/home-1', '/home-2', '/home-3', '/home-4', '/home-5', '/home-6']

await mkdir('shots/variants', { recursive: true })
const browser = await chromium.launch()

async function shoot(name, viewport, waitMs, options = {}) {
  const page = await browser.newPage({ viewport, ...options })
  const errors = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`)
  })
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
  const slug = name === '/' ? 'root' : name.slice(1)
  await page.goto(`${baseUrl}${name}`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(waitMs)
  await page.screenshot({ path: `shots/variants/${slug}-${viewport.width}.png` })
  if (errors.length) console.log(`ERRORS ${name} @${viewport.width}:`, errors.join(' | '))
  else console.log(`ok ${name} @${viewport.width}`)
  return { page, errors }
}

for (const route of routes) {
  const { page } = await shoot(route, { width: 1440, height: 900 }, 3500)
  await page.close()
}
for (const route of routes) {
  const { page } = await shoot(
    route,
    { width: 390, height: 844 },
    3000,
    { isMobile: true, hasTouch: true },
  )
  await page.close()
}

// Navigate back and forth through the switcher, watching for errors.
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const navErrors = []
page.on('console', (message) => {
  if (message.type() === 'error') navErrors.push(message.text())
})
page.on('pageerror', (error) => navErrors.push(error.message))
await page.goto(`${baseUrl}/home-2`, { waitUntil: 'networkidle' })
await page.waitForTimeout(1500)
for (let i = 0; i < 4; i += 1) {
  await page.getByRole('link', { name: /Next/ }).click()
  await page.waitForTimeout(1200)
  console.log('next ->', page.url())
}
for (let i = 0; i < 5; i += 1) {
  await page.getByRole('link', { name: /Previous/ }).click()
  await page.waitForTimeout(1200)
  console.log('prev ->', page.url())
}
await page.goBack()
await page.waitForTimeout(1200)
console.log('back ->', page.url())
console.log(navErrors.length ? `NAV ERRORS: ${navErrors.join(' | ')}` : 'navigation ok, no errors')
await page.close()
await browser.close()
