const { chromium } = require('playwright-core')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
async function run() {
  const browser = await chromium.launch({
    channel: process.env.NT_CHANNEL || 'chrome',
    headless: true,
    args: ['--disable-gpu'],
  })
  const page = await browser.newPage({
    locale: 'zh-CN',
    viewport: { width: 1280, height: 692 },
    reducedMotion: 'reduce',
    deviceScaleFactor: 1.5,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e))
  page.setDefaultTimeout(10000)
  const dialog = page.locator('dialog.finance-modal')
  const snapshot = async (name) => {
    if (process.env.NT_SHOTS)
      await dialog.screenshot({
        animations: 'disabled',
        path: path.join(process.env.NT_SHOTS, 'fund-' + name + '.png'),
      })
  }
  const click = async (name) => page.getByRole('button', { name }).first().click()
  const cash = () => page.locator('.metric-0').first().click()
  const data = () => page.evaluate(() => JSON.parse(localStorage.getItem('neural-tide:v1:save-0')))
  const verify = async (label, width, height) => {
    await page.setViewportSize({ width, height })
    await page.mouse.move(2, 2)
    await page.evaluate(() => document.fonts.ready)
    const fit = await dialog.evaluate((el) => {
      const box = (c) => el.querySelector(c).getBoundingClientRect()
      const opts = box('.capital-options'),
        bar = box('.modal-links')
      const panels = box('.treasury'),
        dialog = el.getBoundingClientRect()
      const scroll = el.querySelector('.modal-content')
      return {
        w: Math.round(dialog.width),
        h: Math.round(dialog.height),
        over: scroll.scrollHeight - scroll.clientHeight,
        wide: scroll.scrollWidth - scroll.clientWidth,
        clip: Math.round(Math.max(0, -dialog.y, dialog.bottom - innerHeight)),
        overlap: Math.ceil(Math.max(opts.bottom, panels.bottom) - bar.y),
      }
    })
    console.log(label, width, height, JSON.stringify(fit))
    if (label === 'start' && [1280, 1024, 390, 360, 1536, 960, 320].includes(width))
      await snapshot(width + '-' + height)
    if (fit.over > 1 || fit.wide > 1 || fit.clip > 0 || fit.overlap > 0)
      errors.push([label, width, height, fit])
  }
  try {
    await page.goto(pathToFileURL(path.resolve(__dirname, '../dist/site/index.html')).href)
    await click('单人游戏')
    await page.locator('.setup-right select').nth(1).selectOption('normal')
    assert.equal(await page.locator('.setup-right .subtle-text').count(), 0)
    await page.locator('.setup-right select').nth(1).selectOption('easy')
    await page.locator('.setup-right select').nth(2).selectOption('1')
    await page.locator('.setup-body .mono').last().fill('LUMEN')
    await page.locator('.setup-footer .primary').click()
    await page.locator('.campus').waitFor()
    await cash()
    const screens = [
      [1280, 692],
      [1536, 864],
      [1920, 1080],
      [1440, 900],
      [1366, 768],
      [1280, 720],
      [1024, 640],
      [960, 600],
      [960, 540],
      [854, 480],
      [768, 600],
      [700, 780],
      [430, 932],
      [390, 844],
      [375, 812],
      [360, 740],
      [375, 667],
      [360, 640],
      [360, 720],
      [320, 568],
      [810, 505],
      [740, 476],
    ]
    for (const [w, h] of screens) await verify('start', w, h)
    await verify('initial', 1280, 692)
    const funding = dialog.locator('.capital-options .primary')
    const before = await dialog.locator('.ledger-total').first().innerText()
    const amount = Number((await funding.innerText()).match(/[0-9]+/)[0])
    await funding.click()
    assert.equal((await data()).orders.at(-1).kind, 'finance')
    await cash()
    assert.ok(
      (await dialog.locator('.ledger-total').first().innerText()).includes(
        (await data()).game.companies[0].cash + amount + 'M'
      )
    )
    await verify('plan', 1280, 692)
    await verify('plan', 390, 844)
    await verify('plan', 960, 640)
    await click(/撤销融资/)
    assert.equal((await data()).orders.length, 0)
    assert.equal(await dialog.locator('.ledger-total').first().innerText(), before)
    await click(/承接技术咨询/)
    assert.equal((await data()).orders.at(-1).kind, 'consult')
    await cash()
    await verify('consult', 1280, 692)
    await click(/撤销技术咨询/)
    assert.equal((await data()).orders.length, 0)
    await click('资本周期')
    await page.locator('.page .treasury').waitFor()
    await cash()
    await click(/经营方针/)
    await page.locator('.policy-list').waitFor()
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
