const assert = require('node:assert/strict')
const path = require('node:path'),
  root = path.resolve(__dirname, '..')
const { chromium } = require('playwright-core')
const [W = '1280', H = '720', prefix = 'desk', set = 'all'] = process.argv.slice(2)
;(async () => {
  const browser = await chromium.launch({
    channel: process.env.NT_CHANNEL || 'chrome',
    headless: true,
    args: ['--disable-gpu', '--no-first-run'],
  })
  const p = await browser.newPage({
    viewport: { width: Number(W), height: Number(H) },
    reducedMotion: 'reduce',
    locale: 'zh-CN',
  })
  p.on('pageerror', (e) => {
    console.log('ERROR', e)
    process.exitCode = 1
  })
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 320))
  })
  p.setDefaultTimeout(17000)
  const btn = (t) => p.getByRole('button', { name: t, exact: true }).first().click()
  const dockLayout = () => p.locator('.dock nav button, .plan-toggle, .end-turn').evaluateAll(buttons =>
    buttons.map(button => {
      const { x, y, width, height } = button.getBoundingClientRect()
      return [x, y, width, height].map(Math.round)
    })
  )
  const shot = async (label) => {
    await p.evaluate(() => document.fonts.ready)
    await p.waitForTimeout(100)
    const over = await p.evaluate(() =>
      [...document.querySelectorAll('*')]
        .filter((e) => e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 3 && !e.closest('svg'))
        .slice(0, 12)
        .map((e) => [e.tagName, e.className, e.scrollWidth - e.clientWidth])
    )
    const dims = await p.evaluate(() => {
      const main = document.querySelector('.game-main,.setup-scroll')
      return main ? [main.clientHeight, main.scrollHeight] : null
    })
    const cut = await p.evaluate(() =>
      [...document.querySelectorAll('.end-turn, .setup-footer .primary')].some((el) => {
        const r = el.getBoundingClientRect()
        return r.width && (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1 || r.top < -1)
      })
    )
    if (cut) {
      console.error('ERROR', label, '底栏主按钮超出窗口')
      process.exitCode = 1
    }
    console.log(label, JSON.stringify(over), JSON.stringify(dims))
    if (process.env.NT_SHOTS && (set === 'all' || set.split(',').includes(label)))
      await p.screenshot({ path: path.join(process.env.NT_SHOTS, prefix + label + '.png') })
  }
  try {
    await p.goto(require('node:url').pathToFileURL(path.join(root, 'dist/site/index.html')).href)
    await shot('title')
    await btn('单人游戏')
    await p.locator('.setup-heritage input').check()
    await p.locator('.setup-scroll').evaluate((el) => (el.scrollTop = 0))
    await shot('setup')
    assert.ok(await p.locator('.setup-quick').evaluate(el =>
      el.scrollWidth <= el.clientWidth + 1 &&
      el.querySelector('.minor').getBoundingClientRect().right <= el.nextElementSibling.getBoundingClientRect().left
    ), '新手推荐和创立公司不能重叠')
    await p.locator('.setup-body .mono').last().fill('HARBOR')
    await p.locator('.setup-footer .primary').click()
    for (let i = 0; i < 6; i++) {
      const option = p.locator('.origin-choice').nth(i % 3)
      await option.waitFor()
      if (!i) await shot('origins')
      await option.click()
      if (i === 1) await shot('options')
      await p.locator('.setup-footer .primary').click()
    }
    await btn('进入园区')
    await shot('campus')
    assert.ok(await p.locator('.plan-toggle').isVisible(), '园区底栏应显示剩余行动点')
    const layout = await dockLayout()
    for (const [i, key] of [
      'research',
      'model',
      'resources',
      'market',
      'business',
      'industry',
      'victory',
    ].entries()) {
      await p
        .locator('.dock nav button')
        .nth(i + 1)
        .click()
      await shot(key)
      assert.deepEqual(await dockLayout(), layout, key + ' 切页后底栏位置或尺寸变化')
      const tabs = await p.locator('.page-head .tabs button').count()
      for (let k = 1; k < tabs; k++) {
        await p.locator('.page-head .tabs button').nth(k).click()
        await shot(key + k)
      }
    }
  } catch (e) {
    console.log(e.message)
    console.log((await p.locator('body').innerText()).slice(0, 1300))
    await shot('failed')
    process.exitCode = 1
  }
  await browser.close()
})()
