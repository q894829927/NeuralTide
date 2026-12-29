// 8 个独立浏览器存储会话，在同一台机器上联机。可传入桌面版路径作为第一席。
const assert = require('node:assert/strict'),
  path = require('node:path'),
  fs = require('node:fs'),
  os = require('node:os')
const { chromium, _electron } = require('playwright-core')
const { serve } = require('../dist/host.cjs')
const jsQR = require('jsqr'),
  sharp = require('sharp')
const lan = !!process.env.NT_LAN,
  golden = !!process.env.NT_GOLDEN
const exe = process.argv[2],
  root = path.join(__dirname, '../dist/site')
const data = fs.mkdtempSync(path.join(process.env.NT_TEMP || os.tmpdir(), 'neural-8player-'))
const factions = [0, 5, 1, 3, 18, 4, 13, 2]
const names = [
  'OpenAI',
  'DeepSeek',
  '谷歌 DeepMind',
  '英伟达',
  'Stability AI',
  'Anthropic',
  '微软',
  'Meta',
]
const btn = (p, name) =>
  p
    .getByRole('button', { name, exact: typeof name === 'string' })
    .first()
    .click()
let desktop
const shot = async (p, s) => {
  if (!process.env.NT_SHOTS) return
  await p.evaluate(() => document.fonts.ready)
  const file = path.join(process.env.NT_SHOTS, 'eight' + s + '.png')
  if (desktop && p === desktop.page) {
    // 后台运行的桌面窗口可能不再主动重绘。直接读取该窗口当前的画面。
    const png = await desktop.window.evaluate(async (w) =>
      (await w.webContents.capturePage()).toPNG().toString('base64')
    )
    assert.ok(png.length > 100, '桌面窗口尚未完成绘制')
    fs.writeFileSync(file, Buffer.from(png, 'base64'))
  } else {
    await p.screenshot({ path: file, timeout: 30000 })
  }
}
// 让八个浏览器席位独立操作。读取上一轮已写入的公开局势来制定行动，
// 鼠标与键盘完成全部提交，然后将真实存档与独立结算结果逐字段核对。
async function fullGame(pages, file, initial) {
  require('tsx/cjs')
  const controls = require('./controls.cjs')
  const { botOrders } = require('../src/game/bot.ts')
  const { preview } = require('../src/game/plan.ts')
  const { resolve } = require('../src/game/engine.ts')
  const ui = pages.map((p, id) => controls(p, id))
  const paths = ['tech', 'market', 'civic', 'market', 'eco', 'civic', 'tech', 'eco']
  let g = initial
  let count = initial.companies.length
  const kinds = new Set([golden ? 'consult' : 'research'])
  while (!g.finish) {
    const plans = g.companies.map((c) => botOrders(g, c.id, paths[c.id]))
    const expected = JSON.parse(JSON.stringify(resolve(g, plans)))
    await Promise.all(
      pages.map(async (p, id) => {
        const { act, c } = ui[id]
        let orders = []
        for (const a of plans[id]) {
          try {
            orders = await act(a, g, orders)
            count++
            kinds.add(a.kind)
          } catch (e) {
            console.error('动作失败', g.turn + 1, id, a, (await p.locator('body').innerText()).slice(-620))
            throw e
          }
        }
        await c('.end-turn')
        const yes = p.getByRole('button', { name: '确认提交' })
        if (await yes.isVisible()) await yes.click()
      })
    )
    await Promise.all(
      pages.map(async (p, id) => {
        try {
          await p.locator(expected.finish ? '.result-hero' : 'dialog.report-modal').waitFor()
        } catch (err) {
          console.error(
            '未看到结算',
            g.turn + 1,
            id,
            plans[id],
            (await p.locator('body').innerText()).slice(-620)
          )
          throw err
        }
      })
    )
    const actual = JSON.parse(fs.readFileSync(file, 'utf8'))
    assert.equal(actual.seats.length, 8)
    assert(actual.seats.every((s) => !s.auto))
    assert(!actual.late?.length)
    if (JSON.stringify(actual.game) !== JSON.stringify(expected)) {
      for (let i = 0; i < 8; i++) {
        if (JSON.stringify(actual.game.companies[i]) !== JSON.stringify(expected.companies[i])) {
          console.error('核对公司', i, plans[i])
          assert.deepEqual(actual.game.companies[i], expected.companies[i])
        }
      }
      assert.deepEqual(actual.game, expected)
    }
    for (const [id, plan] of plans.entries()) {
      if (!plan.some((a) => a.kind === 'project' && a.hearing)) continue
      const company = actual.game.companies[id]
      console.log('公开听证', company.name, '本轮谴责', company.lastPenalty === g.turn, '治理工程', company.project.civic)
      const ordinary = plan.map((a) =>
        a.kind === 'project' && a.hearing ? { kind: 'project', path: a.path } : a
      )
      if (!preview(g, id, ordinary).error) {
        const without = resolve(g, plans.map((list, j) => (j === id ? ordinary : list)))
        const winners = without.finish?.shared.map((j) => without.companies[j].name)
        console.log(
          '改为普通验收', company.name, '治理工程', without.companies[id].project.civic, '当轮赢家', winners ?? '继续'
        )
      }
    }
    console.log('八席轮', g.turn + 1, '已核对', count, '条指令', kinds.size, '类行动')
    g = actual.game
    if (!g.finish)
      await Promise.all(
        pages.map(async (p) => {
          await p.keyboard.press('Escape')
          await p.locator('dialog.report-modal').waitFor({ state: 'hidden' })
        })
      )
  }
  const titles = await Promise.all(
    pages.map(async (p) => {
      assert.equal(await p.locator('dialog .rank-row:not(.label)').count(), 8)
      return p.locator('.result-hero h2').innerText()
    })
  )
  assert.equal(new Set(titles).size, 1)
  assert(titles[0].includes(g.companies[g.finish.winner].name))
  console.log('八个界面均收到同一结局', titles[0], g.finish, Array.from(kinds))
  await shot(pages[0], 'result')
  await shot(pages[7], 'mobileResult')
}
// 八席的协作、定向供货、稀缺时的优先权和公开争端。只通过实际的按钮和输入框操作。
async function tradeGame(pages, file, initial) {
  require('tsx/cjs')
  const controls = require('./controls.cjs')
  const { resolve } = require('../src/game/engine.ts')
  const { friendly, estranged } = require('../src/game/relations.ts')
  const { cardTerms } = require('../src/game/gpu.ts')
  const ui = pages.map((p, id) => controls(p, id))
  let g = initial
  const say = (move, to) => ({ kind: 'statement', move, to })
  const buy = (slot = 0) => ({ kind: 'buyCard', vendor: 3, slot })
  const stock = (to = -1, use = 'training') => ({
    kind: 'supply',
    quantity: 1,
    to,
    use,
    price: cardTerms(g, g.companies[3], use).reference,
  })
  const snap = async (p, name) => {
    if (!process.env.NT_SHOTS) return
    await p.locator('.toast').waitFor({ state: 'hidden', timeout: 8000 })
    await shot(p, name)
  }
  async function turn(list, inspect) {
    const plans = g.companies.map((c) => list[c.id] || [])
    const expected = resolve(g, plans)
    await Promise.all(
      pages.map(async (p, id) => {
        let orders = []
        const { act } = ui[id]
        for (const action of plans[id]) orders = await act(action, g, orders)
      })
    )
    if (inspect) await inspect()
    await Promise.all(
      pages.map(async (p, id) => {
        await ui[id].c('.end-turn')
        const yes = p.getByRole('button', { name: '确认提交' })
        if (await yes.isVisible()) await yes.click()
      })
    )
    await Promise.all(
      pages.map(async (p) => {
        await p.locator('dialog.report-modal').waitFor()
        await p.keyboard.press('Escape')
        await p.locator('dialog.report-modal').waitFor({ state: 'hidden' })
      })
    )
    const actual = JSON.parse(fs.readFileSync(file, 'utf8'))
    assert.deepEqual(actual.game, JSON.parse(JSON.stringify(expected)))
    g = actual.game
    console.log('八席显卡与外交', g.turn, '轮已结算，核对通过')
  }
  const [host, , , vendor, , , , mobile] = pages
  await ui[3].nav(3, 3)
  await vendor.locator('.gpu-heading button').nth(1).click()
  await snap(vendor, 'supply')
  await turn({
    0: [{ kind: 'propose', to: 3, deal: 'cloud', bonus: 6 }],
    3: [say('friend', 0), { ...stock(0), develop: true }],
  })
  assert.equal(g.reports[0].transfers, -6)
  assert.equal(g.companies[3].stock.to, 0)
  assert.equal(g.companies[3].stock.enhanced, true)
  assert.equal(g.companies[3].gpuDesign.focus, 'training')
  await ui[0].nav(3, 3)
  await snap(host, 'deal')
  await ui[7].nav(3, 3)
  await ui[7].c('[data-vendor="3"]')
  assert.equal(await mobile.locator('.equipment .buy-card').count(), 0)
  await turn({ 0: [buy(), say('agree', 3)], 3: [{ kind: 'accept', from: 0 }] })
  assert.equal(g.pacts[0].bonus, 6)
  assert.equal(g.reports[3].transfers, 6)
  assert(friendly(g, 0, 3))
  assert.equal(g.pacts.length, 1)
  assert.equal(g.companies[3].sold, 1)
  assert.equal(g.companies[0].cards[0].enhanced, true)
  await ui[0].nav(5, 1)
  for (const { id, name } of g.companies.slice(1)) {
    const node = host.locator('.company-node[data-delegate="' + id + '"]')
    // 按住至按钮动画结束再松开，确保鼠标仍在原公司的点击区域内。
    await node.click({ delay: 200 })
    assert.equal(await node.getAttribute('aria-pressed'), 'true', name)
    assert.equal(await host.getByLabel('交涉对象').inputValue(), String(id))
    assert.equal(await host.locator('.contact .company-label').innerText(), name)
  }
  await ui[0].select(host.getByLabel('交涉对象'), 3)
  await snap(host, 'friends')
  await turn({ 3: [stock(-1, 'service')] })
  await ui[7].nav(3, 3)
  await ui[7].c('[data-vendor="3"]')
  await snap(mobile, 'buyMobile')
  await turn({ 0: [buy(1)], 3: [say('sever', 0)], 7: [buy()] })
  assert.equal(g.companies[0].cards.length, 2)
  assert.equal(g.reports[7].bids, 0)
  assert.equal(g.pacts.length, 0)
  await ui[0].nav(3, 3)
  await host.locator('.gpu-heading button').nth(2).click()
  await snap(host, 'devices')
  await ui[0].nav(5, 1)
  await ui[0].select(host.getByLabel('交涉对象'), 3)
  assert.match(await host.locator('.contact').innerText(), /撕毁协议/)
  await snap(host, 'grievance')
  await turn({ 0: [say('denounce', 3)] })
  assert(estranged(g, 0, 3))
  await ui[3].nav(5, 1)
  await ui[3].select(vendor.getByLabel('交涉对象'), 0)
  await snap(vendor, 'conflict')
  await turn({ 3: [say('peace', 0)] })
  await turn({ 0: [say('agree', 3)] })
  assert(!estranged(g, 0, 3))
  await turn({ 3: [stock(0)] })
  const old = g.companies[3].stock
  await turn({ 3: [{ kind: 'quote', price: old.price + 1, to: 1 }] })
  assert.equal(g.companies[3].stock.to, 1)
  await turn({ 3: [{ kind: 'withdraw' }] })
  assert.equal(g.companies[3].stock, undefined)
  console.log('签约金、共享集群、显卡研发与定向供货、同价优先、机位、撕毁协议、谴责、和解、改价与回收通过')
}
async function run() {
  const browser = await chromium.launch({
    channel: process.env.NT_CHANNEL || 'chrome',
    headless: true,
    args: ['--disable-gpu', '--no-first-run', '--renderer-process-limit=3'],
  })
  const pages = [],
    errors = []
  let app, server, invite
  function watch(p) {
    p.setDefaultTimeout(20000)
    p.on('pageerror', (e) => {
      console.error(e)
      errors.push(e)
    })
    p.on('crash', () => errors.push('窗口停止响应'))
    pages.push(p)
    return p
  }
  async function user(i) {
    const c = await browser.newContext({
      viewport:
        i === 0
          ? { width: 1440, height: 900 }
          : i === 7
            ? { width: 390, height: 844 }
            : { width: 1280, height: 720 },
      locale: 'zh-CN',
      reducedMotion: 'reduce',
    })
    return watch(await c.newPage())
  }
  try {
    let h
    if (exe) {
      app = await _electron.launch({
        executablePath: path.resolve(exe),
        env: { ...process.env, NT_TEST_PROFILE: data },
      })
      h = watch(await app.firstWindow())
      if (process.env.NT_SHOTS) desktop = { page: h, window: await app.browserWindow(h) }
    } else {
      server = await serve({ root, data, port: 0, lan })
      h = await user(0)
      await h.goto(server.url)
    }
    await btn(h, '多人联机')
    await btn(h, /创建房间/)
    await h.locator('.setup-right select').first().selectOption('8')
    if (golden || process.env.NT_FULL) await h.getByLabel(/游戏节奏/).selectOption(golden ? '4' : '1')
    await h.getByLabel(/联机计时/).selectOption('120')
    await h.locator('.setup-body .mono').last().fill(process.env.NT_MATCH_SEED || 'EIGHT')
    await btn(h, '建立房间')
    await h.locator('.lobby').waitFor()
    const expected = (await h.locator('.wrap-anywhere').innerText()).trim()
    const address = new URL(expected)
    if (lan) assert.notEqual(address.hostname, '127.0.0.1')
    else address.hostname = '127.0.0.1'
    invite = address.href
    assert.equal(await h.locator('.lobby-members .member-row').count(), 8)
    await btn(h, '扫码加入')
    await h.locator('.invite-code svg').waitFor()
    const bytes = await h.locator('.invite-code svg').screenshot()
    const { data: image, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    assert.equal(jsQR(new Uint8ClampedArray(image), info.width, info.height)?.data, expected)
    console.log('解码二维码与原邀请链接完全一致，测试线路', lan ? '局域网网卡' : '本机回环')
    await shot(h, 'qr')
    assert.ok((await h.locator('.invite-code').innerText()).includes(address.searchParams.get('room')))
    await h.keyboard.press('Escape')
    for (let i = 1; i < 8; i++) {
      const p = await user(i)
      await p.goto(invite)
      await p.locator('dialog select').first().selectOption(String(factions[i]))
      await btn(p, '加入房间')
      await p.locator('.lobby').waitFor()
      await btn(p, '准备')
      await h.locator('.lobby-members .member-row').nth(i).getByText('已准备').waitFor()
    }
    await shot(h, 'lobby')
    await shot(pages[7], 'phone')
    const order = await h.locator('.lobby-members .member-row b').allTextContents()
    assert.deepEqual(
      order.map((x) => x.split(' · ')[0].trim()),
      names
    )
    await pages[7].getByLabel('房间消息').fill('八席已准备，开始对战')
    await btn(pages[7], '发送')
    await h.getByText(/八席已准备/).waitFor()
    await btn(h, '开始对战')
    await Promise.all(pages.map((p) => p.locator('.campus').waitFor()))
    assert.equal(await h.locator('.ready-strip .seat:visible').count(), 8)
    console.log('八端分别入席，手机席位与主机已交换消息', order)
    for (const [i, p] of pages.entries()) {
      await p.bringToFront()
      if (golden) {
        await p.locator('.metric-0').first().press('Enter')
        await p.getByRole('button', { name: /承接技术咨询/ }).press('Enter')
      } else {
        await p.locator('.point-0').press('Enter')
        await p.locator('.tech-actions .primary').press('Enter')
      }
      await p.locator('.end-turn').press('Enter')
      await p.getByRole('button', { name: '确认提交' }).press('Enter')
      if (i < 7) await h.getByRole('button', { name: new RegExp('撤回.*' + (i + 1) + '/8') }).waitFor()
      if (i === 0) {
        const time = pages[7].locator('.world-strip .turn-clock')
        await time.waitFor()
        assert.match(await time.innerText(), /^[12]:\d\d$/)
        await shot(pages[7], 'timer')
      }
      if (i === 6) {
        await h.bringToFront()
        const strip = h.locator('.ready-strip')
        assert.equal(await strip.locator('[data-status="submitted"]').count(), 7)
        assert.equal(await strip.locator('[data-status="thinking"]').count(), 1)
        assert.match(await strip.locator('[data-status="submitted"]').first().getAttribute('title'), /已提交$/)
        assert.match(await strip.locator('[data-status="thinking"]').getAttribute('title'), /思考中$/)
        const summary = await strip.getAttribute('aria-label')
        assert.match(summary, /已提交/)
        assert.match(summary, /思考中/)
        await shot(h, 'ready')
        await btn(h, '对战房间')
        await shot(h, 'room')
        assert.equal(await h.locator('dialog .member-row').count(), 8)
        await h.keyboard.press('Escape')
      }
    }
    await Promise.all(
      pages.map(async (p) => {
        await p.locator('dialog.report-modal').waitFor()
        await p.keyboard.press('Escape')
        await p.locator('.campus').waitFor()
      })
    )
    await h.bringToFront()
    await h.locator('.dock nav button').nth(7).click()
    await btn(h, '行业排名')
    assert.equal(await h.locator('.rank-row:not(.label)').count(), 8)
    await shot(h, 'standings')
    const file = path.join(data, exe ? '联机存档' : '', address.searchParams.get('room') + '.json')
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'))
    assert.equal(saved.game.turn, 1)
    assert.equal(saved.config.grace, 120)
    assert.equal(saved.deadline, undefined)
    assert.equal(!!saved.config.golden, golden)
    assert.equal(saved.game.companies.filter((c) => !c.bot && c.techs.length === (golden ? 10 : 1)).length, 8)
    if (golden) assert.ok(saved.game.companies.every((c) => c.cluster === 2 && c.models.length === 1))
    if (process.env.NT_TRADE) await tradeGame(pages, file, saved.game)
    else if (process.env.NT_FULL) await fullGame(pages, file, saved.game)
    assert.deepEqual(errors, [])
    console.log(
      '八份手动计划、首轮同步、八席排名与主机存档通过',
      exe ? '桌面 + 7 个 Chrome 会话' : '8 个 Chrome 会话'
    )
  } catch (e) {
    for (const i of [0, pages.length - 1])
      if (pages[i] && !pages[i].isClosed())
        console.error(i, (await pages[i].locator('body').innerText()).slice(-520))
    throw e
  } finally {
    await browser.close()
    if (app) await app.close()
    if (server) await server.close()
    console.log('独立测试数据', data)
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
