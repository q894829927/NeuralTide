// 使用真实客户端控件逐条下达命令。对照引擎验证计划与结算，不向存档或界面注入游戏状态。
const path = require('node:path'),
  root = path.resolve(__dirname, '..'),
  fs = require('node:fs'),
  os = require('node:os'),
  assert = require('node:assert/strict')
const { chromium, _electron } = require('playwright-core')
const { botOrders } = require(root + '/src/game/bot.ts')
const controls = require('./controls.cjs')
const { resolve } = require(root + '/src/game/engine.ts')
const { FACTIONS, ROUTES } = require(root + '/src/game/catalog.ts')
const { turnLabel } = require(root + '/src/game/history.ts')
const { pathToFileURL } = require('node:url')
const exe = process.env.NT_EXE,
  origins = !!process.env.NT_ORIGINS
const [
  WORLD = 'HARBOR',
  SPEED = '1',
  DIFF = 'normal',
  ROUTE = 'market',
  PREFIX = 'path',
  control = 'normal',
] = process.argv.slice(2)
const main = async () => {
  const profile = exe && fs.mkdtempSync(path.join(process.env.NT_TEMP || os.tmpdir(), 'neural-play-'))
  if (profile) console.log('独立测试数据', profile)
  const browser = exe
    ? await _electron.launch({
        executablePath: path.resolve(exe),
        env: { ...process.env, NT_TEST_PROFILE: profile },
      })
    : await chromium.launch({
        channel: process.env.NT_CHANNEL || 'chrome',
        headless: true,
        args: ['--disable-gpu', '--no-first-run'],
      })
  const p = exe
    ? await browser.firstWindow()
    : await browser.newPage({
        viewport: { width: 1440, height: 900 },
        reducedMotion: 'reduce',
        locale: 'zh-CN',
      })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e)
    console.error('pageerror', e)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error('console', m.text().slice(0, 400))
    }
  })
  p.setDefaultTimeout(18000)
  const shot = async (s) => {
    if (process.env.NT_SHOTS) {
      await p.evaluate(() => document.fonts.ready)
      if (process.env.NT_CLEAN_SHOTS) await l('.toast').waitFor({ state: 'hidden', timeout: 6500 })
      await p.screenshot({
        animations: 'disabled',
        timeout: 30000,
        path: path.join(process.env.NT_SHOTS, PREFIX + s + '.png'),
      })
    }
  }
  const get = async (i = 0) =>
    p.evaluate((index) => JSON.parse(localStorage.getItem('neural-tide:v1:save-' + index)), i)
  const esc = () => p.keyboard.press('Escape')
  const { c, l, btn, nav, select, act } = controls(p, 0, shot)
  const checkQueue = async (expected) => {
    const state = await get(),
      actual = state.orders
    assert.deepEqual(actual, JSON.parse(JSON.stringify(expected)))
    return state
  }
  let current = '',
    g,
    orders = [],
    i = 0,
    proofs = 0,
    coverage = {},
    started = Date.now()
  try {
    if (!exe) await p.goto(pathToFileURL(path.join(root, 'dist/site/index.html')).href)
    await p.getByRole('button', { name: '单人游戏' }).waitFor()
    await shot('title')
    await btn('单人游戏')
    assert.equal(await l('.firm-card').count(), 6)
    await l('[aria-label="搜索公司名称"]').fill('小米')
    assert.match(await l('.firm-card').innerText(), /小米/)
    await l('[aria-label="搜索公司名称"]').fill('')
    await btn('浏览全部 30 家公司')
    await btn('下一页公司')
    await l('.firm-card').last().click()
    assert.equal(await l('.input-icon input').inputValue(), '苹果')
    await btn('下一页公司')
    assert.equal(await l('.firm-card').count(), 10)
    await l('.firm-card').last().click()
    assert.equal(await l('.input-icon input').inputValue(), '百川智能')
    await shot('setup3')
    await btn('下一页公司')
    const self = Number(process.env.NT_COMPANY || 0)
    for (let i = 0; i < Math.floor(self / 10); i++) await btn('下一页公司')
    await l('.firm-card')
      .nth(self % 10)
      .click()
    assert.equal(await l('.input-icon input').inputValue(), FACTIONS[self].name)
    const seats = Number(process.env.NT_SEATS || 4)
    await select(l('.setup-right select').first(), seats)
    await btn(/选择对手/)
    const rivals = [1, 15, 19, 3, 6, 29, 13, 0].filter((i) => i !== self).slice(0, seats - 1)
    for (let j = 0; j < rivals.length; j++) await select(l('.rival select').nth(j), rivals[j])
    if (seats === 8) await shot('rivals')
    await btn('确认阵容')
    await select(l('.setup-right select').nth(1), DIFF)
    await select(l('.setup-right select').nth(2), SPEED)
    await l('.setup-body .mono').last().fill(WORLD)
    if (origins) await l('.setup-heritage input').check()
    await shot('setup')
    await c('.setup-footer .primary')
    await l(origins ? '.origin-frame' : '.campus').waitFor()
    const opening = (await get()).game
    g = opening
    assert.deepEqual(
      g.companies.map((x) => x.faction),
      [self, ...rivals]
    )
    console.log(
      'NEW',
      g.config,
      g.companies.map((x) => x.name)
    )
    if (origins) {
      assert.equal(opening.turn, -6)
      for (let i = 0; i < 6; i++) {
        current = '科研序章 ' + (i + 1)
        const a = { kind: 'origin', index: [0, 2, 0, 0, 0, 2][i] }
        await l('.origin-choice').nth(a.index).click()
        await checkQueue([a])
        if ([0, 2, 5].includes(i)) await shot('early' + i)
        if (i === 2) {
          await btn('实验室记录')
          await shot('labnotes')
          await esc()
          await btn('保存进度')
          await l('.save-slot').nth(1).click()
          assert.deepEqual((await get(2)).orders, [a])
          await p.reload()
          await btn('继续经营')
          await l('.save-slot').nth(2).click()
          await l('.origin-frame').waitFor()
          assert.equal(await l('.origin-choice').nth(a.index).getAttribute('aria-pressed'), 'true')
        }
        const expected = resolve(
          g,
          g.companies.map((c) => (c.id === 0 ? [a] : botOrders(g, c.id)))
        )
        await c('.origin-frame .setup-footer .primary')
        await p.waitForFunction(
          (t) => JSON.parse(localStorage.getItem('neural-tide:v1:save-0'))?.game.turn === t,
          expected.turn
        )
        g = (await get()).game
        assert.deepEqual(g, JSON.parse(JSON.stringify(expected)))
      }
      await l('.heritage-lines').waitFor()
      await shot('heritage')
      await btn('进入园区')
      console.log('六次选题、存档继承与传承加成正确', g.origins.leaders)
    }
    await l('.campus').waitFor()
    await shot('campus')
    await c('.blank-order')
    await l('.shortcuts').waitFor()
    await esc()
    current = '发布与技术依赖撤回'
    await c('.landmark.point-0')
    await btn(/卷积网络/, l('.tech-grid'))
    await c('.tech-actions .primary')
    await l('.tech-actions .link').first().click()
    await btn('推荐方案')
    await shot('recipe')
    await btn(/选用精简上线/)
    await select(l('.studio-editor select').nth(0), 'cnn')
    await l('input[aria-label="模型名称"]').fill('前哨 · 星港')
    await c('.launch')
    let state = await get()
    assert.equal(state.orders[1].design.name, '前哨 · 星港')
    await shot('market0')
    await c('.planned .order button')
    assert.equal((await get()).orders.length, 2)
    await btn('撤销')
    await btn('撤销')
    await checkQueue([])
    await nav(0)
    const manual = control === 'guided'
    if (manual) {
      await btn('研究院', l('.campus'))
      await btn(/序列编码/)
      await c('.tech-actions .primary')
      await l('.tech-actions .link').first().click()
      await btn('推荐方案')
      await btn(/选用精简上线/)
      await c('.launch')
      await nav(3, 1)
      await c('.auction-bid .primary')
      orders = (await get()).orders
    }
    let examined = false
    while (!g.finish) {
      if (g.turn === 3) {
        current = '追踪胜利目标'
        const name = ROUTES[ROUTE === 'auto' ? 'tech' : ROUTE].name + '胜利'
        await btn('选择胜利目标')
        await btn(name, l('dialog'))
        await shot('goal')
        await btn('追踪' + name)
        await l('.agenda .goal-strip').waitFor()
        assert.equal((await get()).orders.length, 0)
        await p.reload()
        await btn('继续经营')
        await l('.save-slot').first().click()
        await l('.agenda .goal-strip').waitFor()
        assert.ok((await l('.agenda .goal-strip').innerText()).includes(name))
        await c('.agenda .goal-strip')
        await btn('取消追踪')
        await btn('选择胜利目标')
        await btn(name, l('dialog'))
        await btn('追踪' + name)
        await checkQueue([])
        console.log('目标切换、取消、重新加载不影响行动与存档')
      }
      if (!examined && g.turn >= 7) {
        const c0 = g.companies[0]
        const past = c0.retired.find((m) => m.license !== 'open')
        if (past) {
          current = '版本库 · ' + past.name
          await nav(2, 2)
          await l('.model-index').getByText(past.name, { exact: true }).first().click()
          await shot('versions')
          await c('.version-main .copy-recipe')
          assert.equal(await l('.studio-editor select').first().inputValue(), past.arch)
          await nav(2, 2)
          await l('.model-index').getByText(past.name, { exact: true }).first().click()
          await c('.version-main .derive')
          assert.equal(await l('.studio-editor select').nth(2).inputValue(), past.id)
          await nav(2, 2)
          await l('.model-index').getByText(past.name, { exact: true }).first().click()
          await btn(/开放旧版/)
          await checkQueue([{ kind: 'publishArchive', model: past.id }])
          await btn('撤销')
          await checkQueue([])
          await nav(2, 1)
          await shot('public')
          await nav(2, 2)
          await l('.version-shelf select').first().selectOption('-1')
          const child = g.companies.flatMap((c) => [...c.models, ...c.retired]).find((x) => x.base)
          if (child) {
            await l('.model-index').getByText(child.name, { exact: true }).first().click()
            await l('.lineage-row').first().click()
            assert.ok(await l('.lineage-row').count())
            await shot('family')
          }
          console.log('退役配置、衍生、旧版开源及撤销通过')
          examined = true
        }
      }
      let plan = manual && g.turn === 0 ? orders : botOrders(g, 0, ROUTE === 'auto' ? undefined : ROUTE)
      for (const a of plan.slice(orders.length)) {
        current = JSON.stringify(a)
        const state = await checkQueue(await act(a, g, orders))
        orders = state.orders
        coverage[a.kind] = (coverage[a.kind] || 0) + 1
        if (a.kind === 'trial') proofs++
      }
      if (g.turn === 0) {
        await btn('保存进度')
        await l('.save-slot').first().click()
        const s = await get(1)
        assert.deepEqual(s.orders, orders)
        await p.reload()
        await btn('继续经营')
        await l('.save-slot').nth(1).click()
        await l('.game-shell').waitFor()
        await checkQueue(orders)
      }
      if (g.turn === 6) {
        await nav(1)
        await shot('tech')
      }
      if (g.turn === 9) {
        await nav(4)
        await shot('market')
      }
      if (g.turn === 10) {
        await nav(6, 3)
        await shot('capital')
        await nav(3, 2)
        await shot('grid')
        await nav(4)
        await l('.market-page .trend').scrollIntoViewIfNeeded()
        await shot('prices')
      }
      if (g.turn === 13) {
        await nav(7, 1)
        assert.equal(await l('.rank-row.mine > div > small').innerText(), g.companies[0].techs.length + ' 项技术')
        await shot('rank')
        await l('.rank-row:not(.mine):not(.label)').first().click()
        await l('.intel-entry').first().waitFor()
        await shot('intel')
        await btn('对比走势')
        assert.equal(await l('.comparison .trend .flow>span').count(), 2)
        await btn('利润')
        await l('.comparison').scrollIntoViewIfNeeded()
        await l('.comparison .scrub input').press('ArrowLeft')
        assert.equal(await l('.comparison .scrub input').inputValue(), String(g.turn - 2))
        await shot('compare')
      }
      if (g.industry.waves.length === 6 && proofs === 1) {
        await nav(6, 1)
        await shot('trials')
      }
      if (g.industry.waves.length === 7) {
        await nav(0)
        await shot('agi')
        await nav(7)
        await shot('winpaths')
      }
      const expected = resolve(
        g,
        g.companies.map((c) => (c.id === 0 ? orders : botOrders(g, c.id)))
      )
      current = '结束回合 ' + g.turn
      await c('.end-turn')
      if (await p.getByRole('button', { name: '确认结束' }).isVisible()) await btn('确认结束')
      await p.waitForFunction((t) => {
        const x = JSON.parse(localStorage.getItem('neural-tide:v1:save-0'))
        return x.game.turn > t || x.game.finish
      }, g.turn)
      const next = (await get()).game
      if (
        next.companies[0].cash !== expected.companies[0].cash ||
        JSON.stringify(next.finish) !== JSON.stringify(expected.finish)
      )
        throw Error('settlement mismatch!')
      const me = next.companies[0]
      console.log(
        'turn',
        g.turn + 1,
        turnLabel(g),
        orders.map((x) => x.kind).join(' '),
        'score',
        me.history.at(-1).score,
        'cash',
        me.cash,
        'next',
        turnLabel(next),
        'wave',
        next.industry.waves.length
      )
      g = next
      orders = []
      await l('dialog[open]').waitFor()
      if (!g.finish) {
        if (g.turn === 1 || (g.industry.start === g.turn && g.industry.waves.length > 4))
          await shot('report' + g.turn)
        await c('dialog .modal-actions .primary')
      }
    }
    await shot('result')
    assert.equal(await l('dialog .rank-row.mine > div > small').innerText(), g.companies[0].techs.length + ' 项技术')
    assert((await l('dialog .rank-row button').count()) === 0)
    assert(
      (await l('dialog .rank-row:not(.label)').first().innerText()).includes(
        g.companies[g.finish.winner].name
      )
    )
    await btn('评分明细')
    await shot('points')
    await btn('被改写的历史')
    await shot('history')
    await btn('查看棋盘')
    await nav(7, 2)
    await shot('summary')
    await btn('查看结局')
    await btn('主菜单')
    await btn('返回主菜单')
    await btn('产业档案')
    if (origins) {
      await btn('科研序章')
      await l('.old-art').waitFor()
      await l('.library-menu button').last().click()
      await btn('进入创业时代')
      await l('.archive-art').waitFor()
    }
    await btn(/对局记录/)
    await l('.recap-stats').waitFor()
    await shot('legacy')
    await btn('重演此局')
    await btn('创立公司')
    await l(origins ? '.origin-frame' : '.campus').waitFor()
    assert.deepEqual((await get()).game, opening)
    console.log('30 家公司分页、评分明细、对局记录、重演初始局面逐字段一致')
    console.log('FINISH', g.finish, coverage, 'seconds', (Date.now() - started) / 1000)
    assert.equal(errors.length, 0)
  } catch (err) {
    console.error('FAIL', current, String(err).slice(0, 600))
    console.error((await l('body').innerText()).slice(0, 1750))
    await shot('fail')
    process.exitCode = 1
  } finally {
    await browser.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
