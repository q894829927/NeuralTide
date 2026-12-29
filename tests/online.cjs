// npm run build 后用两个隔离的浏览器会话从大厅走到终局。传 EXE 路径时第一席使用真正的桌面客户端。
const path = require('node:path'),
  fs = require('node:fs'),
  os = require('node:os'),
  assert = require('node:assert/strict')
const { chromium, _electron } = require('playwright-core')
const { serve } = require('../dist/host.cjs')
const exe = process.argv[2]
const screenshotDir = process.env.NT_SHOTS,
  origins = !!process.env.NT_ORIGINS
const root = path.join(__dirname, '../dist/site')
const data = fs.mkdtempSync(path.join(process.env.NT_TEMP || os.tmpdir(), 'neural-2player-'))
async function test() {
  const browser = await chromium.launch({
    channel: process.env.NT_CHANNEL || 'chrome',
    headless: true,
    args: ['--disable-gpu', '--no-first-run'],
  })
  const page = () =>
    browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', locale: 'zh-CN' })
  let app, server, h, j
  const btn = (p, name, el = p) =>
    el
      .getByRole('button', { name, exact: typeof name === 'string' })
      .first()
      .click()
  const shot = async (p, s) => {
    if (screenshotDir)
      await p.screenshot({
        timeout: 30000,
        path: path.join(screenshotDir, (exe ? 'desktop' : 'online') + s + '.png'),
      })
  }
  const errors = []
  const check = (p) => {
    p.setDefaultTimeout(18000)
    p.on('pageerror', (e) => {
      errors.push(e)
      console.error(e)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text())
        console.error(m.text().slice(0, 340))
      }
    })
  }
  const click = (p, s) => p.locator(s).first().click()
  const esc = (p) => p.keyboard.press('Escape')
  const submit = async (p) => {
    await click(p, '.end-turn')
    if (await p.getByRole('button', { name: '确认提交' }).isVisible()) await btn(p, '确认提交')
  }
  const chat = async (p, s) => {
    await p.getByLabel('房间消息').fill(s)
    await btn(p, '发送')
  }
  const waitTurn = async (p, t) => {
    await p.waitForFunction(
      (x) =>
        Number(document.querySelector('.agenda-heading strong')?.textContent) === x ||
        document.querySelector('.result-hero'),
      t
    )
    if (
      (await p.locator('dialog.report-modal').isVisible()) ||
      (await p.locator('dialog .report-kpis').isVisible())
    )
      await esc(p)
  }
  try {
    if (exe) {
      app = await _electron.launch({
        executablePath: path.resolve(exe),
        env: { ...process.env, NT_TEST_PROFILE: data },
      })
      h = await app.firstWindow()
    } else {
      server = await serve({ root, data, port: 0, lan: false })
      h = await page()
      await h.goto(server.url)
    }
    check(h)
    await btn(h, '多人联机')
    await btn(h, /创建房间/)
    await h.getByLabel(/游戏节奏/).selectOption('1')
    await h.locator('.setup-body .mono').last().fill('NEURAL2')
    if (origins) await h.locator('.setup-heritage input').check()
    await btn(h, '建立房间')
    await h.locator('.lobby').waitFor()
    const address = await h.locator('.wrap-anywhere').first().innerText(),
      code = address.split('room=')[1]
    assert.match(code, /^[A-Z2-9]{6}$/)
    const url = 'http://127.0.0.1:' + new URL(address).port + '/?room=' + code
    const remote = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      reducedMotion: 'reduce',
      locale: 'zh-CN',
    })
    j = await remote.newPage()
    check(j)
    await j.goto(url)
    assert.equal(await j.getByPlaceholder('ABC123').inputValue(), code)
    await j.locator('dialog select').first().selectOption('5')
    await btn(j, '加入房间')
    await j.locator('.lobby').waitFor()
    await chat(j, '一起冲击 AGI 试验')
    await h.getByText(/一起冲击/).waitFor()
    await chat(h, '我从视觉出发')
    await j.getByText(/我从视觉/).waitFor()
    await j.locator('.setup-left select').last().selectOption('2')
    await btn(j, /保存并准备/)
    await h
      .getByText(/已准备/)
      .first()
      .waitFor()
    if (!exe) await shot(h, 'lobby')
    await btn(h, '开始对战')
    if (origins) {
      const years = [1956, 1966, 1973, 1986, 1997, 2009]
      for (let i = 0; i < 6; i++) {
        await Promise.all(
          [h, j].map((p) =>
            p
              .locator('.origin-years .now')
              .filter({ hasText: String(years[i]) })
              .waitFor()
          )
        )
        await h
          .locator('.origin-choice')
          .nth(i % 3)
          .click()
        await btn(h, '提交计划')
        await btn(h, '撤回计划')
        await btn(h, '提交计划')
        await h.getByRole('button', { name: '撤回计划' }).waitFor()
        assert.equal(await j.locator('.origin-choice.picked').count(), 0)
        await j
          .locator('.origin-choice')
          .nth((i + 1) % 3)
          .click()
        await btn(j, '提交计划')
      }
      await Promise.all([h, j].map((p) => btn(p, '进入园区')))
      console.log('科研序章双端提交、撤销及创业通过')
    }
    await Promise.all([h, j].map((p) => p.locator('.campus').waitFor()))
    assert.equal(await j.locator('.corp b').innerText(), 'Meta')
    await click(h, '.point-0')
    await click(h, '.tech-actions .primary')
    await click(j, '.point-1')
    await btn(j, /选用精简上线/)
    await click(j, '.launch')
    await submit(j)
    await j.getByRole('button', { name: /1\/2 已提交.*撤回/ }).waitFor()
    assert.equal(await h.locator('.planned .order').count(), 1)
    const originalSize = j.viewportSize()
    await j.setViewportSize({ width: 320, height: 568 })
    assert.ok(await j.locator('.end-turn.locked').evaluate(el =>
      el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= innerWidth
    ), '窄屏提交人数和撤回按钮应完整显示')
    await j.setViewportSize(originalSize)
    await j.reload()
    await btn(j, /重返房间/)
    await j.getByRole('button', { name: /1\/2 已提交.*撤回/ }).waitFor()
    assert.equal(await j.locator('.planned .order').count(), 1)
    await click(j, '.end-turn')
    await j.getByRole('button', { name: '提交计划' }).waitFor()
    assert.equal(await j.locator('.planned .order').count(), 1)
    await submit(h)
    await h.getByRole('button', { name: /1\/2 已提交.*撤回/ }).waitFor()
    await submit(j)
    await Promise.all([h, j].map((p) => waitTurn(p, 2)))
    console.log('大厅、换公司、双向聊天、首轮、重载恢复、撤回后重交通过')
    assert.equal(await j.locator('.online-btn .unread').count(), 0)
    await btn(h, '对战房间')
    await chat(h, '分工提交试验')
    await j.locator('.online-btn .unread').waitFor()
    await btn(j, '对战房间')
    await j.getByText(/分工提交试验/).waitFor()
    await esc(j)
    await j.locator('.online-btn .unread').waitFor({ state: 'detached' })
    await j.close()
    await h.locator('.member-row').nth(1).getByText(/离线/).waitFor()
    assert.match(await h.locator('.ready-strip [data-status="offline"]').getAttribute('title'), /离线$/)
    await btn(h, '电脑代管', h.locator('.member-row').nth(1))
    await h.locator('.member-row').nth(1).getByText('代管').waitFor()
    assert.match(await h.locator('.ready-strip [data-status="auto"]').getAttribute('title'), /代管$/)
    await esc(h)
    await click(h, '.point-1')
    await btn(h, /选用精简上线/)
    await click(h, '.launch')
    await submit(h)
    await waitTurn(h, 3)
    console.log('离线委托电脑后继续通过')
    j = await remote.newPage()
    check(j)
    await j.goto(url)
    await btn(j, /重返房间/)
    await j.getByRole('button', { name: '取消代管' }).waitFor()
    await click(j, '.end-turn')
    await j.getByRole('button', { name: '提交计划' }).waitFor()
    await btn(j, '对战房间')
    await btn(j, '电脑代管', j.locator('.member-row').nth(1))
    await j.locator('.member-row').nth(1).getByText('代管').waitFor()
    await esc(j)
    console.log('重连、恢复手动、重新代管通过')
    for (let i = 3; i <= 24; i++) {
      if (await h.locator('.result-hero').isVisible()) break
      if (i % 3 === 0) {
        await click(h, '.point-0')
        const a = h.locator('.tech-actions .primary')
        if (await a.isEnabled()) await a.click()
      }
      if (i % 4 === 0) {
        await click(h, '.dock nav button')
        await click(h, '.point-3')
        const bid = h.locator('.auction-bid .primary').first()
        if (await bid.isEnabled()) await bid.click()
      }
      await submit(h)
      await waitTurn(h, i + 1)
    }
    await h.locator('.result-hero').waitFor()
    assert.equal(await h.locator('dialog .rank-row:not(.label)').count(), 4)
    await j.locator('.result-hero').waitFor()
    assert.equal(await h.locator('.result-hero h2').innerText(), await j.locator('.result-hero h2').innerText())
    await shot(h, 'end')
    const file = path.join(data, exe ? '联机存档' : '', code + '.json'),
      room = JSON.parse(fs.readFileSync(file, 'utf8'))
    assert(room.game.finish && room.seats[1].auto)
    assert(room.game.companies[0].count >= 1)
    assert.equal(room.game.companies[1].name, 'Meta')
    const title = await h.locator('.result-hero h2').innerText()
    await btn(h, '主菜单')
    await btn(h, '返回主菜单')
    await btn(h, '多人联机')
    await btn(h, /创建房间/)
    await btn(h, '建立房间')
    await h.locator('.lobby').waitFor()
    await h.reload()
    await btn(h, '多人联机')
    await click(h, '.recent-rooms summary')
    const older = h.locator('.recent-rooms button').filter({ hasText: code })
    assert.match(await older.innerText(), /OpenAI.*已完结/s)
    await older.click()
    await h.locator('.result-hero').waitFor()
    assert.equal(await h.locator('.result-hero h2').innerText(), title)
    console.log('房间未读提示、跨房间重连与回顾通过')
    assert.deepEqual(errors, [])
    console.log(
      '联机结算、存盘通过',
      room.game.turn + 1,
      room.game.finish,
      exe ? 'Electron + Chrome' : 'Chrome 双端'
    )
  } catch (e) {
    for (const [p, x] of [
      [h, 'host'],
      [j, 'guest'],
    ])
      if (p && !p.isClosed()) {
        console.error(x, (await p.locator('body').innerText()).slice(-480))
        await shot(p, x + 'fail')
      }
    throw e
  } finally {
    await browser.close()
    if (app) await app.close()
    if (server) await server.close()
    console.log('本次测试独立数据目录', data)
  }
}
test().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
