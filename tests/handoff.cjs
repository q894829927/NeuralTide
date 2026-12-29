// 按相同种子从八席接手，实际点击下单、重载、结算，并与纯规则重算的快照比对。
const { chromium, _electron } = require('playwright-core')
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os')
const { pathToFileURL } = require('node:url')
require('tsx/cjs')
const { archiveMatch, replayTurn, annualStandings, takeOver } = require('../src/game/chronicle.ts')
const { resolve } = require('../src/game/engine.ts')
const { botOrders } = require('../src/game/bot.ts')
const { n1 } = { n1: (n) => n.toLocaleString('zh-CN', { maximumFractionDigits: 1 }) }
const exe = process.argv[2]
async function play() {
  const data = exe && fs.mkdtempSync(path.join(process.env.NT_TEMP || os.tmpdir(), 'neural-handoff-'))
  const browser = exe
    ? await _electron.launch({
        executablePath: path.resolve(exe),
        env: { ...process.env, NT_TEST_PROFILE: data },
      })
    : await chromium.launch({
        channel: process.env.NT_CHANNEL || 'chrome',
        headless: true,
        args: ['--disable-gpu'],
      })
  const p = exe
    ? await browser.firstWindow()
    : await browser.newPage({
        viewport: { width: 1440, height: 900 },
        reducedMotion: 'reduce',
        locale: 'zh-CN',
      })
  const errors = []
  p.on('pageerror', (e) => errors.push(e))
  const el = (s) => p.locator(s),
    btn = (text) =>
      p
        .getByRole('button', { name: text, exact: typeof text === 'string' })
        .first()
        .click()
  const shot = async (name) => {
    if (!process.env.NT_SHOTS) return
    await p.evaluate(() => document.fonts.ready)
    await p.screenshot({
      animations: 'disabled',
      path: path.join(process.env.NT_SHOTS, 'handoff' + name + '.png'),
    })
  }
  const snap = () => p.evaluate(() => JSON.parse(localStorage.getItem('neural-tide:v1:save-0')))
  const esc = () => p.keyboard.press('Escape')
  p.setDefaultTimeout(12000)
  try {
    if (!exe) await p.goto(pathToFileURL(path.resolve(__dirname, '../dist/site/index.html')).href)
    await el('.title-menu').waitFor()
    await p.mouse.move(4, 4)
    await shot('fresh')

    const seed = process.env.NT_SEED || 'history-0'
    const seat = Number(process.env.NT_SEAT || 5),
      mode = process.env.NT_POLICY || 'history'
    const same = (x, y, m) => assert.deepEqual(x, JSON.parse(JSON.stringify(y)), m)
    const { nav, act, c } = require('./controls.cjs')(p, seat, shot)
    await btn('年代开局')
    const change = async (loc, val) => el(loc).selectOption(String(val))
    const year = 'select[aria-label="年末局面"]'
    const spec = 'select[aria-label="此前的经营方式"]'
    const start = '[data-start="handoff"]'
    await change(year, 2015)
    await el('input[aria-label="年代开局世界种子"]').fill('TEMP')
    await change(spec, 'auto')
    await el('.standing-row').nth(7).waitFor()
    assert.match(await el('.handoff-top').innerText(), /2015/)
    await change(year, 2026)
    await change(spec, mode)
    await el('input[aria-label="年代开局世界种子"]').fill(seed)
    await el('.standing-row').nth(7).waitFor()
    let g = archiveMatch(seed),
      earlier = g
    const book = []
    while (g.turn < 30) {
      earlier = g
      g = replayTurn(g, mode, book).next
    }
    const values = annualStandings(g, earlier)
    assert.equal(await el('.standing-row').count(), 8)
    for (const [i, company] of g.companies.entries()) {
      const row = el('.standing-row').nth(i)
      const vals = await row.locator(':scope>span').allTextContents()
      assert.deepEqual(vals, [
        company.name,
        n1(values.units[i]) + ' 万',
        n1(values.api[i]) + 'M',
        String(values.forks[i]),
        String(values.community[i]),
        String(values.cards[i]),
      ])
      await row.click()
      assert.equal(await el('.handoff-card h3').innerText(), company.name)
      assert.equal(await el('.handoff-product').count(), company.models.length)
    }
    await el('.standing-row').nth(seat).click()
    await p.mouse.move(4, 4)
    await shot('board')
    await btn('公司历程')
    await shot('history')
    if (mode !== 'auto') assert.ok((await el('.step-line a').count()) > 0)
    await btn('产业格局')
    if (!exe) {
      await p.setViewportSize({ width: 390, height: 844 })
      await shot('phone')
      await p.setViewportSize({ width: 1280, height: 720 })
      await shot('small')
      await p.setViewportSize({ width: 1440, height: 900 })
    }
    await c(start)
    await el('.dock nav').waitFor()
    const beginning = takeOver(g, seat, mode)
    same((await snap()).game, beginning, '接手席位与前史')
    assert.match(await el('.corp').innerText(), new RegExp(beginning.companies[seat].name))
    await nav(5, 2)
    await shot('projects')
    if (!exe) {
      await p.setViewportSize({ width: 390, height: 844 })
      await shot('phoneproject')
      await p.setViewportSize({ width: 1440, height: 900 })
    }
    await nav(4, 2)
    await shot('plans')
    const control = el('.program-option .act:enabled')
    if (await control.count()) {
      await control.first().click()
      const updated = await snap()
      assert.equal(updated.orders[0].kind, 'program')
      await shot('planned')
      if (!exe) {
        await p.setViewportSize({ width: 390, height: 844 })
        await shot('phonemarket')
        await p.setViewportSize({ width: 1440, height: 900 })
      }
      await p.reload()
      await btn('继续经营')
      assert.ok((await el('.save-slot').first().innerText()).includes(g.companies[seat].name))
      await el('.save-slot').first().click()
      await el('.dock nav').waitFor()
      same((await snap()).orders, updated.orders, '重读原席位的专项计划')
    }
    g = beginning
    let count = 0
    while (!g.finish) {
      let orders = (await snap()).orders
      if (!orders.length) {
        for (const a of botOrders(g, seat)) {
          orders = await act(a, g, orders)
          same((await snap()).orders, orders, '下达 ' + a.kind + ' 计划')
        }
      }
      count += orders.length
      const expected = resolve(
        g,
        g.companies.map((x) => (x.id === seat ? orders : botOrders(g, x.id)))
      )
      await c('.end-turn')
      if (await p.getByRole('button', { name: '确认结束' }).isVisible()) await btn('确认结束')
      await p.waitForFunction((t) => {
        const s = JSON.parse(localStorage.getItem('neural-tide:v1:save-0'))
        return s.game.turn > t || s.game.finish
      }, g.turn)
      const actual = (await snap()).game
      same(actual, expected, '结算第 ' + (g.turn + 1) + ' 轮')
      g = actual
      await el('dialog[open]').waitFor()
      if (!g.finish) await c('dialog .modal-actions .primary')
    }
    await shot('result')
    await btn('主菜单')
    await btn('返回主菜单')
    await shot('title')
    await btn('产业档案')
    await btn(/对局记录/)
    await el('.recap-stats').waitFor()
    await btn('重演此局')
    await el('.standing-row').nth(7).waitFor()
    assert.equal(await el(spec).inputValue(), mode)
    await c(start)
    await el('.dock nav').waitFor()
    same((await snap()).game, beginning, '同一公司重演')
    assert.deepEqual(errors, [])
    console.log(JSON.stringify({ seed, seat, mode, count, turn: g.turn + 1, finish: g.finish }))
  } catch (e) {
    console.error((await el('body').innerText()).slice(-900), errors)
    await shot('problem')
    throw e
  } finally {
    await browser.close()
    if (data) console.log('独立测试数据', data)
  }
}
play().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
