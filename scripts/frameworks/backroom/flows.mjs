// Run this same file with a React, Vue Vite or Nuxt Backroom URL.
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium, firefox, webkit } from 'playwright-core'

const [base, output, ...selected] = process.argv.slice(2)
if (!base || !output) throw new Error('Usage: node flows.mjs <Backroom URL> <screenshot directory> [flow ...]')
const engine = process.env.KF_BACKROOM_BROWSER ?? 'chromium'
const browser = await { chromium, firefox, webkit }[engine].launch({ headless: true, ...(engine === 'chromium' ? { channel: 'chrome' } : {}) })
const entries = new Map()
const scenario = (name, run) => entries.set(name, run)
const button = (parent, name) => parent.getByRole('button', { name, exact: typeof name === 'string' }).filter({ visible: true }).first()
const visible = (locator) => locator.waitFor({ state: 'visible' })
const text = (page, literal) => page.getByText(literal, { exact: typeof literal === 'string' }).filter({ visible: true }).first()
const option = (page, name) => page.getByRole('option', { name, exact: typeof name === 'string' }).filter({ visible: true }).first()
const dialog = (page, name) => page.getByRole('dialog', { name })
const heading = (page, name) => page.getByRole('heading', { name, exact: typeof name === 'string', level: 1 })

async function downloaded(page, trigger, extension, content) {
  const [download] = await Promise.all([page.waitForEvent('download'), trigger.click()])
  assert.ok(download.suggestedFilename().endsWith(extension), download.suggestedFilename())
  assert.equal(await download.failure(), null)
  const payload = await readFile(await download.path(), 'utf8')
  assert.match(payload, content)
}

scenario('sign-in', async ({ page, go, shot }) => {
  await go('/sign-in', 'Sign in')
  await page.getByRole('textbox', { name: 'Email' }).fill('niamh@tidelineprints.com')
  await page.getByLabel('Password', { exact: true }).fill('tideline-2026')
  await button(page, 'Sign in').click()
  await visible(heading(page, 'Enter your code'))
  await shot('code')
  await page.locator('input[autocomplete=one-time-code]').fill('246810')
  const verify = button(page, 'Verify')
  if (await verify.isVisible() && await verify.isEnabled()) await verify.click()
  await visible(heading(page, 'Dashboard'))
})

scenario('fulfil-refund', async ({ page, go, shot }) => {
  await go('/orders/1460', '#1460')
  await button(page, 'Fulfil order').click()
  const fulfil = dialog(page, /Fulfil order/)
  await fulfil.getByRole('textbox', { name: /Tracking number/ }).fill('CE123456789IE')
  await shot('fulfil')
  await button(fulfil, 'Fulfil order').click()
  await visible(text(page, /CE123456789IE/))
  await button(page, 'Refund').click()
  const refund = dialog(page, /Refund order/)
  const amount = refund.locator('input[data-slot=number-input-control]')
  await amount.fill('5')
  await amount.press('Tab')
  assert.match(await button(refund, /^Refund/).getAttribute('data-agent-confirm'), /Refunds money/)
  await shot('refund')
  await button(refund, /^Refund/).click()
  await visible(text(page, 'Partly refunded'))
})

scenario('cancel-order', async ({ page, go, shot }) => {
  await go('/orders/1460', '#1460')
  await button(page, 'More actions').click()
  await page.getByRole('menuitem', { name: 'Cancel order' }).click()
  const confirmation = page.getByRole('alertdialog')
  assert.match(await button(confirmation, 'Cancel order').getAttribute('data-agent-confirm'), /Cancels order/)
  await shot('confirm')
  await button(confirmation, 'Cancel order').click()
  await visible(text(page, 'Cancelled'))
})

scenario('new-order', async ({ page, go, shot }) => {
  await go('/orders/new', 'Create order')
  await button(page, 'Continue').click()
  await visible(text(page, 'Choose who the order is for.'))
  await shot('customer')
  await page.getByRole('combobox', { name: 'Customer', exact: true }).fill('Clara')
  await option(page, /Clara/).click()
  await button(page, 'Continue').click()
  await visible(text(page, 'Prints'))
  await shot('items')
  await button(page, 'Add').click()
  await button(page, 'Continue').click()
  await visible(text(page, 'Shipping'))
  await shot('shipping')
  await button(page, 'Continue').click()
  await visible(text(page, 'How is it paid?'))
  await shot('review')
  await button(page, /^Create order ·/).click()
  await visible(heading(page, /^#\d+$/))
  await visible(text(page, 'Order created by staff.'))
})

scenario('variant-save', async ({ page, go, shot }) => {
  await go('/products/p01')
  const price = page.getByRole('table', { name: 'Variants' }).getByLabel(/^Price, /).first()
  await price.fill('105')
  await price.press('Tab')
  const saveBar = page.locator('[data-dirty]')
  await shot('save-bar')
  await button(saveBar, 'Save').click()
  await saveBar.waitFor({ state: 'detached' })
  assert.match(await price.inputValue(), /105/)
})

scenario('adjust-stock', async ({ page, go, shot }) => {
  await go('/inventory', 'Inventory')
  const stock = button(page, /^Adjust stock, /)
  const previous = await stock.getAttribute('aria-label')
  const expected = Number(previous.match(/(\d+) available$/)[1]) + 2
  await stock.click()
  await page.getByRole('combobox', { name: 'Reason' }).click()
  await option(page, 'Correction').click()
  await page.locator('input[aria-label="Change by"]').fill('2')
  await shot('correction')
  await button(page, 'Save').click()
  await visible(button(page, previous.replace(/\d+ available$/, `${expected} available`)))
})

scenario('customer-export', async ({ page, go, shot }) => {
  await go('/customers', 'Customers')
  await button(page, 'Add customer').click()
  const add = dialog(page, 'Add customer')
  await add.getByRole('textbox', { name: 'Name', exact: true }).fill('Nora Byrne')
  await add.getByRole('textbox', { name: 'Email', exact: true }).fill('nora.byrne@example.com')
  await add.getByRole('textbox', { name: 'Town or city', exact: true }).fill('Galway')
  await shot('adding')
  await button(add, 'Add customer').click()
  await visible(heading(page, 'Nora Byrne'))
  await page.getByRole('link', { name: 'Back to customers' }).click()
  await downloaded(page, button(page, 'Export'), '.csv', /Nora Byrne,nora\.byrne@example\.com/)
})

scenario('reviews', async ({ page, go, shot }) => {
  await go('/reviews', 'Reviews')
  await page.getByRole('link', { name: /^Review: / }).first().click()
  const reply = page.getByRole('textbox', { name: 'Reply to the review' })
  if (!(await reply.isVisible())) await button(page, 'Edit').click()
  await reply.fill('Thanks for choosing our print shop.')
  await button(page, /^(Save|Post) reply$/).click()
  await visible(text(page, 'Thanks for choosing our print shop.'))
  await shot('reply')
  await page.getByRole('link', { name: 'Back to reviews' }).click()
  await page.getByRole('link', { name: /^Review: / }).nth(1).click()
  const hide = button(page, 'Hide from the shop')
  assert.ok(await hide.getAttribute('data-agent-confirm'))
  await hide.click()
  await visible(text(page, 'Hidden: only the team sees this review.'))
})

scenario('discounts', async ({ page, go, shot }) => {
  await go('/discounts', 'Discounts')
  await button(page, 'Create discount').click()
  await page.getByPlaceholder('WINTER25').fill('SHIPNEW')
  await page.getByRole('radio', { name: 'Free shipping', exact: true }).or(button(page, 'Free shipping')).click()
  await shot('create')
  await button(dialog(page, 'Create discount'), 'Create discount').click()
  await visible(button(page, 'Edit SHIPNEW'))
  await button(page, 'Import').click()
  await page.locator('input[type=file]').setInputFiles({
    name: 'discounts.csv', mimeType: 'text/csv',
    buffer: Buffer.from('code,kind,value,minimum,applies_to,starts,ends,limit\nTESTCSV,percent,15,0,all,2027-03-01,2027-03-31,200\n'),
  })
  await shot('import')
  await button(page, 'Import 1').click()
  await visible(button(page, 'Edit TESTCSV'))
})

scenario('payout', async ({ page, go, shot }) => {
  await go('/payouts', 'Payouts')
  await page.getByRole('link', { name: /Next payout,/ }).click()
  await visible(page.getByRole('table', { name: 'Payments and refunds in this payout' }))
  await shot('detail')
  await downloaded(page, button(page, 'Export'), '.csv', /Payout,Status,Sent \(UTC\)/)
})

scenario('documents', async ({ page, go, shot }) => {
  await go('/orders/1458/invoice', 'Invoice INV-1458')
  await button(page, 'Print').click()
  assert.equal(await page.evaluate(() => window.printedByBackroom), true)
  await page.emulateMedia({ media: 'print' })
  assert.equal(await page.locator('[data-print-hide]').isVisible(), false)
  assert.equal(await page.locator('[data-print-root] article').isVisible(), true)
  await page.emulateMedia({ media: 'screen' })
  await downloaded(page, button(page, 'Download as PDF'), '-invoice-1458.pdf', /^%PDF-/)
  await shot('invoice')
  await go('/orders/1458/packing-slip', 'Packing slip · #1458')
  await page.getByRole('checkbox', { name: /^Packed:/ }).first().check()
  await downloaded(page, button(page, 'Download as PDF'), '-packing-slip-1458.pdf', /^%PDF-/)
  await shot('packing-slip')
})

const shippingReply = 'Prints are made to order and ship within 3 working days. Ireland takes 1 to 2 days, the rest of Europe 3 to 5.'
scenario('inbox', async ({ page, go, shot }) => {
  await go('/inbox', 'Inbox')
  await page.getByRole('link', { name: /Oak frame for the gift order/ }).click()
  await button(page, 'Saved replies').click()
  await shot('saved-replies')
  await page.getByRole('menuitem', { name: 'Shipping times', exact: true }).click()
  const editor = page.getByRole('textbox', { name: /^Reply to / })
  assert.equal(await editor.inputValue(), shippingReply)
  await button(page, 'Send').click()
  await visible(text(page, shippingReply))
  assert.equal(await editor.inputValue(), '')
})

scenario('team-role', async ({ page, go }) => {
  await go('/settings/team', 'Settings')
  const role = page.getByRole('combobox', { name: 'Role for Tomás Reilly' })
  await role.click()
  await option(page, 'Admin').click()
  assert.match(await role.innerText(), /Admin/)
})

scenario('appearance-command', async ({ page, go, shot }) => {
  await go('', 'Dashboard')
  await button(page, 'Appearance settings').click()
  const appearance = dialog(page, 'Appearance')
  for (const val of ['Compact', 'Right to left', 'Springy', 'Dark']) await text(appearance, val).click()
  assert.equal(await page.locator('[data-slot=sidebar-provider]').getAttribute('data-density'), 'compact')
  assert.equal(await page.locator('html').getAttribute('dir'), 'rtl')
  assert.equal(await page.locator('html').getAttribute('data-motion'), 'springy')
  assert.match(await page.locator('html').getAttribute('class'), /\bdark\b/)
  await shot('appearance')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Meta+b')
  assert.notEqual(await page.locator('[data-slot=sidebar-provider]').getAttribute('data-collapsed'), null)
  await page.keyboard.press('Meta+k')
  const command = page.getByRole('combobox', { name: 'Search pages, orders and commands' })
  await visible(command)
  await command.pressSequentially('1458')
  await visible(option(page, /1458/))
  await shot('command')
  await command.press('Enter')
  await visible(heading(page, '#1458'))
})

scenario('history', async ({ page, go }) => {
  await go('/orders', 'Orders')
  const search = page.getByPlaceholder('Search by order, name or email')
  await search.fill('1458')
  await page.waitForURL((url) => url.searchParams.get('q') === '1458')
  await page.getByRole('link', { name: 'Order 1458' }).click()
  await visible(heading(page, '#1458'))
  await page.goBack()
  await visible(heading(page, 'Orders'))
  assert.equal(await search.inputValue(), '1458')
  await page.goForward()
  await visible(heading(page, '#1458'))
  await go('/unknown-page')
  await visible(heading(page, /404|page not found/i))
})

scenario('touch-orders', async ({ page, go, shot }) => {
  await go('/orders', 'Orders')
  await page.getByRole('link', { name: 'Order 1460' }).tap()
  await visible(heading(page, '#1460'))
  await button(page, 'Fulfil order').tap()
  await visible(dialog(page, /Fulfil order/))
  await shot('390-fulfil')
})

async function focusedByTab(page, selector) {
  for (let i = 0; i < 120; i++) {
    await page.keyboard.press('Tab')
    if (await page.locator(':focus').evaluate((element, selector) => element.matches(selector), selector)) {
      assert.equal(await page.locator(':focus').evaluate((element) => element.matches(':focus-visible')), true)
      return
    }
  }
  assert.fail(`Could not reach ${selector} by Tab`)
}
scenario('keyboard', async ({ page, go, shot }) => {
  await go('/orders', 'Orders')
  await focusedByTab(page, 'a[aria-label="Order 1460"]')
  await page.keyboard.press('Enter')
  await visible(heading(page, '#1460'))
  const fulfil = button(page, 'Fulfil order')
  await fulfil.evaluate((element) => { element.setAttribute('data-flow-target', 'fulfil') })
  await focusedByTab(page, '[data-flow-target=fulfil]')
  await page.keyboard.press('Enter')
  const field = dialog(page, /Fulfil order/).getByRole('textbox', { name: /Tracking number/ })
  await visible(field)
  assert.equal(await field.evaluate((element) => element === document.activeElement), true)
  await page.keyboard.type('CE123456789IE')
  await shot('focused')
  await page.keyboard.press('Enter')
  await visible(text(page, /CE123456789IE/))
})

async function act(page, steps) {
  return page.evaluate((steps) => window.__kfAgent.act({ steps }), steps)
}
async function agentStep(page, label, action, args) {
  const snapshot = await page.evaluate(() => window.__kfAgent.snapshot())
  const item = snapshot.find((entry) => !entry.offPage && entry.label === label && entry.actions.includes(action))
  assert.ok(item, `Agent cannot ${action} on ${label}`)
  return { ref: item.ref, action, args }
}
scenario('agent-period', async ({ page, go }) => {
  await go('', 'Dashboard')
  const step = await agentStep(page, 'Period', 'setValue', ['7'])
  assert.equal((await act(page, [step])).ok, true)
  await visible(button(page, 'Export the last 7 days of orders as CSV'))
})
scenario('agent-inbox', async ({ page, go }) => {
  await go('/inbox/t1')
  const message = 'The shop can prepare the parcel today.'
  const label = await page.getByRole('textbox', { name: /^Reply to / }).getAttribute('aria-label')
  assert.equal((await act(page, [await agentStep(page, label, 'setValue', [message])])).ok, true)
  assert.equal((await act(page, [await agentStep(page, 'Send', 'press')])).ok, true)
  await visible(text(page, message))
})
scenario('agent-confirm', async ({ page, go, shot }) => {
  await go('/orders/1460', '#1460')
  assert.equal((await act(page, [await agentStep(page, 'Refund', 'press')])).ok, true)
  const refund = dialog(page, /Refund order/)
  await visible(refund)
  assert.equal((await act(page, [await agentStep(page, 'Amount', 'setValue', [5])])).ok, true)
  const submit = button(refund, /^Refund/)
  let step = await agentStep(page, (await submit.innerText()).trim(), 'press')
  let result = act(page, [step])
  const confirmation = page.getByRole('alertdialog', { name: 'Allow the assistant to do this?' })
  await visible(confirmation)
  await shot('approval')
  await button(confirmation, "Don't allow").click({ noWaitAfter: true })
  assert.equal((await result).ok, false)
  await visible(text(page, 'Paid'))
  if (!(await refund.isVisible())) {
    await act(page, [await agentStep(page, 'Refund', 'press')])
    await act(page, [await agentStep(page, 'Amount', 'setValue', [5])])
  }
  step = await agentStep(page, (await button(refund, /^Refund/).innerText()).trim(), 'press')
  result = act(page, [step])
  await button(confirmation, 'Allow').click({ noWaitAfter: true })
  assert.equal((await result).ok, true)
  await visible(text(page, 'Partly refunded'))
})

await mkdir(output, { recursive: true })
const results = []
try {
  for (const [name, run] of entries) {
    if (selected.length && !selected.includes(name)) continue
    const mobile = name === 'touch-orders' || process.env.KF_BACKROOM_MOBILE === '1'
    const context = await browser.newContext({
      viewport: { width: mobile ? 390 : 1440, height: mobile ? 844 : 1000 },
      colorScheme: process.env.KF_BACKROOM_THEME ?? 'light',
      reducedMotion: process.env.KF_BACKROOM_REDUCED === '1' ? 'reduce' : 'no-preference',
      hasTouch: mobile, isMobile: mobile, acceptDownloads: true,
    })
    await context.addInitScript(() => { window.print = () => { window.printedByBackroom = true } })
    // Use matching local photos for an installed template when a fixture asset directory is supplied.
    const page = await context.newPage()
    const errors = []
    const assetDir = process.env.KF_BACKROOM_ASSET_DIR
    await context.route('**/favicon.ico', (route) => route.fulfill({ status: 204, body: '' }))
    if (assetDir) await context.route('https://keyframery.com/demo/**', async (route) => {
      const pathname = new URL(route.request().url()).pathname
      const file = path.join(assetDir, pathname)
      try {
        await route.fulfill({ path: file, headers: { 'access-control-allow-origin': '*' } })
      } catch (error) {
        if (!page.isClosed()) errors.push(error.message)
        await route.abort().catch(() => {})
      }
    })
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => { if (message.type() === 'error' || /hydration/i.test(message.text())) errors.push(message.text()) })
    page.setDefaultTimeout(35_000)
    const shot = (suffix) => page.screenshot({ path: path.join(output, `${name}-${suffix}.png`), animations: 'disabled', timeout: 60_000 })
    try {
      await run({ page, shot, go: async (route, title) => {
        await page.goto(`${base}${route}`, { waitUntil: 'commit', timeout: 90_000 })
        await page.waitForFunction(() => window.__kfAgent && document.querySelector('[data-backroom]'))
        if (title) await visible(heading(page, title))
      } })
      assert.deepEqual(errors, [], 'Console or hydration errors')
      results.push({ name, passed: true })
      console.log(`PASS ${name}`)
    } catch (error) {
      await shot('failed').catch(() => {})
      results.push({ name, passed: false })
      console.log(`FAIL ${name}: ${error.message}`)
      for (const message of new Set(errors)) console.log(`  Browser: ${message}`)
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
const passed = results.filter((result) => result.passed).length
console.log(`${passed}/${results.length} Backroom flows passed (${engine})`)
if (passed !== results.length || !results.length) process.exitCode = 1
