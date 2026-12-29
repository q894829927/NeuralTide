//  6 轮挑战使用真实界面发售三个规格，检查星级、自动存档和继续经营。
require('tsx/cjs')
const { chromium, _electron } = require('playwright-core')
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os')
const { pathToFileURL } = require('node:url')
const exe = process.argv[2]
async function play() {
  const data = exe && fs.mkdtempSync(path.join(process.env.NT_TEMP || os.tmpdir(), 'neural-episode-'))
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
      path: path.join(process.env.NT_SHOTS, 'chapter' + name + '.png'),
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
    await btn('产业档案')
    await btn('产业年表')
    const years = [1956, 1966, 1973, 1986, 1997, 2009, ...Array.from({ length: 24 }, (_, j) => 2012 + j)]
    const choices = el('dialog .library-menu button')
    assert.equal(await choices.count(), years.length)
    for (const [j, year] of years.entries()) {
      await choices.nth(j).click()
      const panel = el('dialog .library-main')
      assert.equal(await panel.locator('.feature-title strong').innerText(), String(year))
      assert.ok(
        (await choices.nth(j).innerText()).includes(await panel.locator('.feature-title h2').innerText())
      )
      assert.equal(await p.getByRole('button', { name: '上一年' }).isDisabled(), year === 1956)
      assert.equal(await p.getByRole('button', { name: '下一年' }).isDisabled(), year === 2035)
      if (year === 2026) {
        assert.ok((await panel.innerText()).includes('Rubin'))
        await shot('archive')
        await btn('下一年')
        assert.equal(await panel.locator('.feature-title strong').innerText(), '2027')
        await btn('上一年')
        assert.equal(await panel.locator('.feature-title strong').innerText(), '2026')
      }
      if (year === 2035) await shot('lastyear')
    }
    await btn('上一年')
    await btn('下一年')
    assert.equal(await el('.feature-title strong').innerText(), '2035')
    await esc()
    await btn('历史挑战')
    assert.equal(await el('.episodes nav button').count(), 8)
    assert.match(await el('.episodes nav button').nth(1).innerText(), /对话窗口/)
    await el('.episodes nav button').nth(1).click()
    await btn('按年代')
    assert.match(await el('.episodes nav button').nth(1).innerText(), /集群生意/)
    assert.equal(await el('.episodes nav button').nth(3).getAttribute('aria-pressed'), 'true')
    await btn('按难度推荐')
    assert.equal(await el('.episodes nav button').nth(1).getAttribute('aria-pressed'), 'true')
    await el('.episodes nav button').first().click()
    await shot('choose')
    if (!exe) {
      await p.setViewportSize({ width: 390, height: 844 })
      await el('.episodes nav button').last().click()
      await shot('phone')
      await p.setViewportSize({ width: 1440, height: 900 })
    }
    for (let i = 0; i < 8; i++) {
      await el('.episodes nav button').nth(i).click()
      assert.equal(await el('.objectives>div').count(), 3)
      if (i === 7) await shot('war')
    }
    await el('.episodes nav button').nth(6).click()
    await btn('接手 阿里巴巴')
    await el('.episode-badge').waitFor()
    assert.equal((await snap()).game.turn, 24)
    assert.match(await el('dialog .episode-hero').innerText(), /第 1 \/ 6 轮/)
    await shot('brief')
    await btn('开始挑战')
    for (let j = 0; j < 6; j++) {
      assert.ok((await el('.agenda-heading .mono').innerText()).includes((j + 1) + ' / 6 轮'))
      assert.equal(await el('.episode-goals > span:not(.spread)').count(), j < 4 ? 3 : 0)
      assert.equal(await el('.choose-goal').count(), 0)
      if (j < 2) {
        await el('.world-strip .news').click()
        await btn(/本轮董事会决策/)
        await el('dialog .tile-btn')
          .nth(j ? 2 : 0)
          .click()
      }
      if (j < 2) {
        const { act } = require('./controls.cjs')(p, 0, shot)
        const { template, openBases } = require('../src/game/economy.ts')
        const { game: g } = await snap(),
          c = g.companies[0]
        const launch = (sector, stat, details) => ({
          kind: 'launch',
          design: {
            ...template(g, c, sector, 3, 0, 'private'),
            base: openBases(g, c).sort((a, b) => b.stat[stat] - a.stat[stat])[0].id,
            ...details,
          },
        })
        const actions =
          j === 0
            ? [
                { kind: 'retire', sector: 2 },
                { kind: 'consult' },
                launch(0, 0, { name: '通义视觉 · 工业', price: 10 }),
                launch(4, 2, { name: '通义千问 · 科研', arch: 'moe', method: 'lite', price: 14 }),
              ]
            : [
                { kind: 'retire', sector: 1 },
                { kind: 'price', sector: 0, value: 13 },
                { kind: 'price', sector: 4, value: 13 },
                { kind: 'expand' },
                { kind: 'host', units: 15, rate: 75 },
                { kind: 'promote', sector: 0 },
              ]
        for (const order of actions) {
          const { game, orders } = await snap()
          const expected = await act(order, game, orders)
          assert.deepEqual((await snap()).orders, expected, JSON.stringify(order))
        }
        if (!j) {
          await el('[data-page="campus"]').click()
          const goals = el('.episode-goals')
          assert.match(await goals.innerText(), /待结算\s*1 \/ 3/)
          assert.match(await goals.innerText(), /待结算\s*2 \/ 2/)
          assert.match(await el('.episode-badge').innerText(), /0\/3/)
          assert.deepEqual((await snap()).game.episode.progress, [0, 0, 0])
          await btn('查看历史挑战')
          assert.equal(await el('dialog .objectives .pending-goal').count(), 2)
          assert.equal(await el('dialog .objectives .completed').count(), 0)
          await btn('返回经营')
        }
      }
      if (j === 2) {
        const { act } = require('./controls.cjs')(p, 0, shot)
        const { game, orders } = await snap()
        const expected = await act({kind:'audit',sector:4},game,orders)
        assert.deepEqual((await snap()).orders,expected)
      }
      if (j >= 2 && j <= 3) {
        await el('.dock nav button').nth(2).click()
        if (await el('.quick-plans').count()) await btn('专家微调')
        await el('.sector-rail button')
          .nth(j === 2 ? 3 : 1)
          .click()
        await el('.sizes button')
          .nth(j - 2)
          .click()
        await el('.licensing button')
          .nth(j < 3 ? 2 : 0)
          .click()
        if (j === 2) {
          const input = el('input[aria-label="模型名称"]')
          const name = await input.inputValue()
          assert.ok(/Qwen|通义/.test(name), name)
          await btn('选择型号')
          const options = el('.name-options b')
          assert.ok((await options.count()) >= 2)
          assert.equal(await options.first().innerText(), name)
          const second = await options.nth(1).innerText()
          await shot('modelname')
          await options.nth(1).click()
          assert.equal(await input.inputValue(), second)
          await input.fill('通义千问 · 云端')
          await el('.sizes button').nth(2).click()
          await el('.sector-rail button').nth(1).click()
          assert.equal(await input.inputValue(), '通义千问 · 云端')
          await btn('推荐方案')
          await btn(/选用精简上线/)
          assert.equal(await input.inputValue(), '通义千问 · 云端')
          await el('.sector-rail button').nth(3).click()
          await el('.sizes button').nth(0).click()
          await el('.licensing button').nth(2).click()
          await btn('选择型号')
          await options.first().click()
        }
        await el('.launch').click()
      }
      if (j === 2) {
        await p.reload()
        await btn('继续经营')
        await el('.save-slot').first().click()
        await el('.episode-badge').waitFor()
        const restored = await snap()
        assert.equal(restored.game.episode.elapsed, 2)
        assert.equal(restored.orders.find((o) => o.kind === 'launch').design.sector, 3)
      }
      await el('.end-turn').click()
      const confirm = p.getByRole('button', { name: '确认结束' })
      if (await confirm.isVisible()) {
        assert.ok((await el('dialog').innerText()).includes('挑战第 ' + (j + 1) + ' / 6 轮'))
        await confirm.click()
      }
      if (j < 5) {
        await el('dialog.report-modal').waitFor()
        await el('.modal-actions .primary').click()
      }
      const { game: g } = await snap()
      assert.equal(g.episode.elapsed, j + 1)
      console.log(j + 1, g.episode.progress)
      if (j === 3) {
        assert.equal((await el('.episode-goals').innerText()).trim(), '三星已达成')
        assert.equal(await el('.episode-goals > span').count(), 1)
        await el('.episode-goals').click()
        assert.equal(await el('dialog .objectives .completed').count(), 3)
        await esc()
        await btn('查看历史挑战')
        await shot('progress')
        await esc()
      }
    }
    await el('dialog .objectives').waitFor()
    await shot('finished')
    const n = await el('dialog .objectives .completed').count()
    assert.equal(n, 3)
    const finished = await snap()
    await btn('末轮简报')
    await el('dialog.report-modal').waitFor()
    assert.match(await el('dialog').innerText(), /挑战末轮简报/)
    assert.doesNotMatch(await el('.modal-actions').innerText(), /进入|本局年表/)
    await btn('经营明细')
    await shot('last-report')
    await esc()
    await el('dialog .objectives').waitFor()
    if (!exe) {
      await p.setViewportSize({ width: 320, height: 568 })
      assert.ok(await el('dialog .modal-actions button').evaluateAll(items => items.every(b => {
        const r = b.getBoundingClientRect()
        return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
      })))
      assert.ok(await el('dialog .episode-hero').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
      await shot('finished-small')
    }
    await btn('末轮简报')
    await btn('领域复盘')
    assert.doesNotMatch(await el('dialog .recap').innerText(), /去市场定价|查看行情/)
    await btn('返回挑战结算')
    assert.deepEqual((await snap()).game, finished.game)
    if (!exe) await p.setViewportSize({ width: 1440, height: 900 })
    await btn('继续经营 阿里巴巴')
    assert.equal(await el('.episode-goals').count(), 0)
    assert.match(await el('.agenda-heading .mono').innerText(), /31 \/ 48 轮/)
    await el('.dock nav button').nth(7).click()
    await btn('行业排名')
    await el('.comparison select').selectOption('2')
    assert.equal(await el('.comparison .trend .flow>span').count(), 2)
    await btn('利润')
    const slider = p.getByLabel('回看已结算的轮次')
    await slider.press('Home')
    assert.match(await el('.comparison-date').innerText(), /2012.*利润/)
    await slider.press('ArrowRight')
    assert.equal(await slider.inputValue(), '1')
    await el('.comparison .trend svg').click({ position: { x: 150, y: 40 } })
    assert.ok(Number(await slider.inputValue()) >= 2)
    await btn('下一轮走势')
    await slider.press('End')
    await btn('上一轮走势')
    assert.equal(await slider.inputValue(), '28')
    await slider.scrollIntoViewIfNeeded()
    await el('.comparison').scrollIntoViewIfNeeded()
    await p.mouse.move(4, 4)
    await shot('compare')
    await btn('最新')
    assert.equal(await slider.inputValue(), '29')
    await el('.end-turn').click()
    await btn('确认结束')
    await el('dialog.report-modal').waitFor()
    assert.equal((await snap()).game.episode.elapsed, 6)
    assert.equal((await snap()).game.turn, 31)
    await esc()
    await btn('查看历史挑战')
    assert.equal(await p.getByRole('button', { name: '末轮简报' }).count(), 0)
    await esc()
    await p.reload()
    await btn('历史挑战')
    assert.equal(await el('.episodes nav button .earned').count(), 3)
    await shot('earned')
    await esc()
    await shot('title')
    // 接手时已有的集群不应算作本轮扩建。无关行动、扩建和撤销只改变对应的预览。
    await btn('历史挑战')
    await el('.episodes nav button').filter({ hasText: '集群生意' }).click()
    await btn('接手 英伟达')
    await btn('开始挑战')
    const cluster = el('.episode-goals > span:not(.spread)').first()
    assert.match(await cluster.innerText(), /1 \/ 4级/)
    await el('.metric-0').click()
    await btn(/承接技术咨询/)
    assert.doesNotMatch(await cluster.innerText(), /待结算/)
    await el('[data-page="resources"]').click()
    await btn(/扩建 \d+M/)
    await el('[data-page="campus"]').click()
    assert.match(await cluster.innerText(), /待结算\s*2 \/ 4级/)
    await p.keyboard.press('Control+z')
    assert.doesNotMatch(await cluster.innerText(), /待结算/)
    assert.match(await cluster.innerText(), /1 \/ 4级/)
    assert.deepEqual(errors, [])
    console.log('1956–2035 逐年档案、选型号、改名、三星挑战、重载计划、续局、走势和星级均已通过')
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
