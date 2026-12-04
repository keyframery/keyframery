// Compare the installed or development Vue admin with the React admin in real browsers.
// KF_BACKROOM_REACT_URL=... KF_BACKROOM_VUE_URL=... node scripts/frameworks/backroom/parity.mjs /tmp/shots [case ...]
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright-core'
import { buildPayouts, orders } from '../../../src/templates/backroom/data.ts'

const output = process.argv[2]
if (!output) throw new Error('Supply an output directory for the screenshots and results.')
const selected = new Set(process.argv.slice(3))
const react = process.env.KF_BACKROOM_REACT_URL ?? `http://127.0.0.1:${process.env.KF_SITE_PORT}/templates/backroom`
const vue = process.env.KF_BACKROOM_VUE_URL ?? 'http://127.0.0.1:4767/admin'
const openOrder = orders.findLast((order) => order.fulfilment === 'unfulfilled' && order.payment === 'paid' && order.status === 'open')
const orderPath = `/orders/${openOrder.number}`
const payout = buildPayouts(orders).at(-1)
const press = (page, name) => page.getByRole('button', { name, exact: true }).filter({ visible: true }).first().click()
const orderMenu = async (page) => press(page, 'More actions')
const startWizard = async (page) => {
  const customer = page.getByRole('combobox', { name: 'Customer' })
  await customer.fill('Clara')
  await page.getByRole('option', { name: /Clara/ }).first().click()
  await press(page, 'Continue')
}
const addPrint = async (page) => {
  await press(page, 'Add')
  await press(page, 'Continue')
}
const views = [
  ['dashboard', ''], ['analytics', '/?tab=analytics'], ['orders', '/orders'], ['order-detail', orderPath],
  ['order-fulfil', orderPath, (page) => press(page, 'Fulfil order')],
  ['order-refund', orderPath, (page) => press(page, 'Refund')],
  ['order-menu', orderPath, orderMenu],
  ['order-cancel', orderPath, async (page) => { await orderMenu(page); await page.getByRole('menuitem', { name: 'Cancel order' }).click() }],
  ['order-customer', '/orders/new'], ['order-items', '/orders/new', startWizard],
  ['order-shipping', '/orders/new', async (page) => { await startWizard(page); await addPrint(page) }],
  ['order-review', '/orders/new', async (page) => { await startWizard(page); await addPrint(page); await press(page, 'Continue') }],
  ['invoice', `${orderPath}/invoice`], ['packing-slip', `${orderPath}/packing-slip`],
  ['packing-slips', `/orders/packing-slips?orders=${openOrder.number},${orders.at(-1).number}`],
  ['products', '/products'], ['product-edit', '/products/p01'], ['product-new', '/products/new'],
  ['inventory', '/inventory'], ['inventory-adjust', '/inventory', async (page) => page.getByRole('button', { name: /^Adjust stock,/ }).first().click()],
  ['customers', '/customers'], ['customer-detail', '/customers/c001'], ['customer-add', '/customers', (page) => press(page, 'Add customer')],
  ['reviews', '/reviews'], ['review-detail', '/reviews/r001'], ['discounts', '/discounts'],
  ['discount-create', '/discounts', (page) => press(page, 'Create discount')], ['discount-import', '/discounts', (page) => press(page, 'Import')],
  ['payouts', '/payouts'], ['payout-detail', `/payouts/${payout.id}`], ['inbox', '/inbox'], ['conversation', '/inbox/t1'],
  ['apps', '/apps'], ['notifications', '/notifications'], ['help', '/help'], ['store-settings', '/settings'],
  ...['account', 'appearance', 'notifications', 'team', 'billing'].map((section) => [`settings-${section}`, `/settings/${section}`]),
  ['sign-in', '/sign-in'], ['sign-in-code', '/verify?member=m1'], ['sign-in-expired', '/verify'], ['sign-up', '/sign-up'],
  ['forgot-password', '/forgot-password'], ['reset-password', '/reset-password?token=demo&email=niamh%40tidelineprints.com'], ['reset-expired', '/reset-password'],
  ...['401', '403', '404', '500', '503'].flatMap((code) => [[`error-${code}`, `/${code}`], [`shell-error-${code}`, `/errors/${code}`]]),
  ['unknown-address', '/missing'], ['command', '', (page) => page.keyboard.press('Meta+k')],
  ['sidebar-collapsed', '', (page) => page.keyboard.press('Meta+b')],
  ['appearance', '', async (page) => {
    const trigger = page.getByRole('button', { name: 'Appearance settings' })
    if (await trigger.isVisible()) await trigger.click()
    else {
      await page.getByRole('button', { name: /Niamh Brennan/ }).click()
      await page.getByRole('menuitem', { name: 'Appearance' }).click()
    }
  }],
]

function normalizeSnapshot(snapshot) {
  const refs = new Map()
  const normalize = (value, field) => {
    if (field === 'ref' && typeof value === 'string' && /^c\d+$/.test(value)) {
      if (!refs.has(value)) refs.set(value, `c${refs.size + 1}`)
      return refs.get(value)
    }
    if (Array.isArray(value)) return value.map((item) => normalize(item))
    if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map((key) => [key, normalize(value[key], key)]))
    return value
  }
  return normalize(snapshot)
}

async function compare(page, first, second) {
  return page.evaluate(async ([left, right]) => {
    const load = async (png) => {
      const image = new Image()
      image.src = `data:image/png;base64,${png}`
      await image.decode()
      return image
    }
    const [a, b] = await Promise.all([load(left), load(right)])
    const canvas = document.createElement('canvas')
    canvas.width = a.width * 2
    canvas.height = a.height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(a, 0, 0)
    ctx.drawImage(b, a.width, 0)
    const leftPixels = ctx.getImageData(0, 0, a.width, a.height).data
    const rightPixels = ctx.getImageData(a.width, 0, a.width, a.height).data
    let changed = 0
    for (let i = 0; i < leftPixels.length; i += 4) {
      if (Math.abs(leftPixels[i] - rightPixels[i]) > 8 ||
          Math.abs(leftPixels[i + 1] - rightPixels[i + 1]) > 8 ||
          Math.abs(leftPixels[i + 2] - rightPixels[i + 2]) > 8) changed++
    }
    return { pair: canvas.toDataURL('image/png').split(',')[1], changedPercent: 100 * changed / (a.width * a.height) }
  }, [first.toString('base64'), second.toString('base64')])
}

await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const thresholds = { changedPercent: 1 }
const results = []
try {
  // Use separate contexts because the shell reads the color scheme and pointer type at mount.
  for (const width of [1440, 390]) for (const colorScheme of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 1000 }, colorScheme, hasTouch: width === 390, isMobile: width === 390, reducedMotion: 'reduce' })
    await context.route('**/*', (route) => new URL(route.request().url()).hostname === '127.0.0.1' || new URL(route.request().url()).hostname === 'localhost' ? route.continue() : route.abort())
    const pages = await Promise.all([context.newPage(), context.newPage()])
    const errors = [[], []]
    pages.forEach((page, index) => {
      page.setDefaultTimeout(18_000)
      page.on('pageerror', (error) => errors[index].push(error.message))
      page.on('console', (msg) => {
        if (msg.type() === 'error' && !msg.text().startsWith('Failed to load resource')) errors[index].push(msg.text())
      })
    })
    for (const [name, route, setup] of views.filter(([name]) => !selected.size || selected.has(name))) {
      errors.forEach((items) => { items.length = 0 })
      const id = `${name}-${colorScheme}-${width}`
      try {
        const attempts = await Promise.allSettled(pages.map(async (page, i) => {
          await page.goto(`${[react, vue][i]}${route}`, { waitUntil: 'domcontentloaded', timeout: 90_000 })
          await page.waitForFunction(() => window.__kfAgent && document.querySelector('[data-page-heading]'))
          await setup?.(page)
          await page.evaluate(() => document.fonts.ready)
          const screenshot = await page.screenshot({ animations: 'disabled', timeout: 45_000 })
          const snapshot = await page.evaluate(() => window.__kfAgent.snapshot())
          return { screenshot, snapshot: normalizeSnapshot(snapshot) }
        }))
        const failures = attempts.flatMap((attempt, i) => attempt.status === 'rejected' ? [`${i === 0 ? 'React' : 'Vue'}: ${attempt.reason.message}`] : [])
        if (failures.length) throw new Error(failures.join('\n'))
        const captures = attempts.map((attempt) => attempt.value)
        const { pair, changedPercent } = await compare(pages[0], ...captures.map(({ screenshot }) => screenshot))
        const agent = JSON.stringify(captures[0].snapshot) === JSON.stringify(captures[1].snapshot)
        await writeFile(path.join(output, `${id}.png`), Buffer.from(pair, 'base64'))
        if (!agent) await writeFile(path.join(output, `${id}.agent.json`), JSON.stringify({ react: captures[0].snapshot, vue: captures[1].snapshot }, null, 2))
        results.push({ id, changedPercent, agent, errors: errors.map((messages) => [...new Set(messages)]) })
        console.log(`${id}: ${changedPercent.toFixed(3)}% changed; agent ${agent ? 'equal' : 'differs'}; ${errors.flat().length} console errors`)
      } catch (error) {
        results.push({ id, error: error.message, errors: errors.map((messages) => [...new Set(messages)]) })
        console.log(`${id}: ${error.message.split('\n').filter((line) => /^(React|Vue): /.test(line)).join(' | ') || error.message.split('\n')[0]}`)
      }
    }
    await context.close()
  }
} finally {
  await browser.close()
  await writeFile(path.join(output, 'parity.json'), JSON.stringify({ thresholds, results }, null, 2))
}
const passed = results.filter((result) => result.changedPercent <= thresholds.changedPercent && result.agent && result.errors.every((messages) => !messages.length)).length
console.log(`${passed}/${results.length} cases passed visual, snapshot and console checks`)
if (passed !== results.length) process.exitCode = 1
