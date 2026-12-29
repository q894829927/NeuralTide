const { chromium } = require('playwright-core')
const path = require('node:path')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')

async function run() {
  const browser = await chromium.launch({
    channel: process.env.NT_CHANNEL || 'chrome',
    headless: true,
    args: ['--disable-gpu'],
  })
  const errors = []
  async function test(width, height, style) {
    const p = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: width === 1280 ? 1.5 : 1,
      locale: 'zh-CN',
      reducedMotion: 'reduce',
    })
    p.on('pageerror', (e) => {
      console.error('pageerror', e)
      errors.push(e)
    })
    p.setDefaultTimeout(4500)
    const l = (s) => p.locator(s)
    const c = (s) => l(s).first().click()
    const btn = (name) =>
      p
        .getByRole('button', { name, exact: typeof name === 'string' })
        .first()
        .click()
    const step = async (n) => {
      await l('.lesson-card[data-step="' + n + '"]').waitFor()
      const result = await l('.lesson-card').evaluate((el) => {
        const rect = el.getBoundingClientRect()
        const main = document.querySelector('.game-main').getBoundingClientRect()
        const dock = document.querySelector('.dock').getBoundingClientRect()
        return [
          el.scrollWidth - el.clientWidth,
          Math.floor(Math.min(main.bottom, rect.bottom) - Math.max(main.top, rect.top)),
          Math.floor(Math.min(main.right, rect.right) - Math.max(main.left, rect.left)),
          Math.floor(rect.bottom - dock.top),
          Math.floor(el.querySelector('.lesson-next').getBoundingClientRect().right - rect.right),
        ]
      })
      assert.ok(
        result[0] <= 1 && Math.min(result[1], result[2]) <= 0 && result[3] <= 0 && result[4] <= 0,
        JSON.stringify([n, width, result])
      )
    }
    const next = () => c('.lesson-next')
    const key = async (name) => p.evaluate((n) => localStorage.getItem('neural-tide:v1:' + n), name)
    const data = async () => JSON.parse(await key('practice'))
    const shot = async (name) => {
      if (!process.env.NT_SHOTS) return
      await p.mouse.move(0, 0)
      await p.evaluate(() => document.fonts.ready)
      await p.screenshot({
        path: path.join(process.env.NT_SHOTS, 'learn-' + width + '-' + name + '.png'),
        animations: 'disabled',
        style: '.toast{opacity:0}',
      })
    }
    try {
      await p.goto(pathToFileURL(path.resolve(__dirname, '../dist/site/index.html')).href)
      await btn('单人游戏')
      await c('.setup-footer .primary')
      await l('.campus').waitFor()
      const existing = await key('save-0')
      assert.ok(existing)
      await p.reload()
      await l('.learn-start').waitFor()
      await shot('main')
      await btn('新手指导')
      await shot('start')
      await btn('开始指导')
      await step(1)
      await shot('campus')
      if (style === 'skip') {
        await c('[data-page="resources"]')
        await btn(/扩建 \d+M/)
        await btn(/短租/)
        await c('.metric-0')
        await c('.consult-line .act')
        await step(1)
        await next()
        await c('dialog .modal-actions .primary')
        assert.equal((await data()).game.turn, 1)
        await step(1)
      }
      if (style === 'normal') {
        await btn('暂停指导')
        assert.equal(await l('.lesson-card').count(), 0)
        await btn('菜单')
        await btn('继续新手指导')
        await step(1)
      }
      await next()
      await l('.tech-actions').waitFor()
      assert.equal(await l('.first-study .tech-node').count(), 5)
      await next()
      assert.ok(await l('.tech-actions .act.primary').evaluate((e) => e === document.activeElement))
      await shot('research')
      if (style === 'open') await c('.tech-grid .tech-node.ready:visible')
      await c('.tech-actions .act.primary')
      await step(2)
      if (style === 'normal') {
        await p.keyboard.press('Control+z')
        await step(1)
        await c('.tech-actions .act.primary')
      }
      await next()
      await l('.launch.lesson-target').waitFor()
      assert.match(await l('.quick-plan[aria-pressed="true"]').innerText(), /精简上线/)
      assert.equal(await l('.lesson-next').innerText(), '查看位置')
      assert.equal(await l('.quick-plan').count(), 3)
      const rivals = new Set((await data()).game.companies.slice(1).flatMap((c) => c.models.map((m) => m.sector)))
      const labels = await l('.sector-rail button').evaluateAll((buttons) => buttons.map((button) => button.textContent))
      labels.forEach((label, i) => assert.equal(label.includes('当前无对手'), rivals.size > 0 && !rivals.has(i)))
      const centers = await l('.sector-rail button > :is(svg, b, span):visible').evaluateAll(items =>
        items.map(item => {
          const { top, height } = item.getBoundingClientRect()
          return top + height / 2
        }))
      assert.ok(Math.max(...centers) - Math.min(...centers) <= 1, '五个领域的图标、名称和需求量应在同一行')
      assert.match(await l('.studio-summary').innerText(), /按当前竞品估算/)
      assert.equal(await l('.pick-recipe').count(), 0)
      assert.ok(await l('.launch-risk').isVisible())
      if (width >= 1120) {
        assert.ok(await l('.launch').evaluate(el =>
          el.getBoundingClientRect().bottom <= document.querySelector('.dock').getBoundingClientRect().top))
      }
      await shot('studio')
      await next()
      assert.ok(await l('.launch.lesson-target').evaluate(e => e === document.activeElement))
      if (style === 'open') await btn(/选用开源扩散/)
      if (style === 'normal') {
        await l('input[aria-label="模型名称"]').fill('OpenAI Wave')
        const before = await data()
        assert.equal(before.lesson.draft.name, 'OpenAI Wave')
        await p.reload()
        await btn('新手指导')
        await btn('继续指导')
        await step(2)
        await next()
        assert.equal(await l('input[aria-label="模型名称"]').inputValue(), 'OpenAI Wave')
        assert.deepEqual((await data()).lesson.draft, before.lesson.draft)
        await btn('专家微调')
        assert.equal(await l('.tool-tile[aria-pressed="true"]').count(), 2)
        const row = l('.mix-grid>div')
          .filter({ has: l('button:first-child:enabled') })
          .first()
        await row.locator('button').first().click()
        await l('.lesson-text h3').filter({ hasText: '调整训练计划' }).waitFor()
        await l('.mix-grid>div').first().locator('button').last().click()
      }
      await step(2)
      await next()
      await shot('launch')
      assert.equal(await l('button.launch .ap-cost').innerText(), '1')
      await c('button.launch')
      await step(3)
      await l('.campus').waitFor()
      assert.equal(await l('.metric-0.lesson-target').count(), 1)
      assert.equal(await l('.price-editor').count(), 0)
      await next()
      await l('dialog.finance-modal').waitFor()
      await step(3)
      assert.equal(await l('.consult-line .act.primary').count(), 1)
      await shot('fund')
      if (style === 'open') await btn(/^融资 \+/)
      else await c('.consult-line .act')
      await step(4)
      if (style === 'skip') {
        await next()
        await c('dialog .tile-btn:not(:disabled)')
      }
      await step(4)
      await c('.end-turn')
      const report = l('dialog .lesson-report')
      await report.waitFor()
      await shot('report')
      const snap = await data()
      assert.equal(snap.game.turn, style === 'skip' ? 2 : 1)
      assert.equal(snap.game.companies[0].models.length, 1)
      assert.ok(await report.locator('.premiere').isVisible())
      assert.equal(await report.locator('.premiere-stats > div').count(), 4)
      assert.equal(await report.locator('.share-bar').count(), 1)
      assert.equal(await l('.replay-launch').count(), 0)
      // 手机同样保留两种名次的比较范围。
      assert.match(await report.locator('.story-body h3').innerText(), /份额(升至|降至)?(并列)?第 \d+ 名|仅你在售/)
      assert.match(await report.locator('.premiere-stats').innerText(), /本领域份额(并列)?第 \d+ 名/)
      assert.match(await report.locator('.premiere-copy').innerText(), /全行业评测(并列)?第\s*\d+/)
      const stamp = report.locator('.premiere-stamp:not(.incident)')
      if (await stamp.count()) assert.match(await stamp.innerText(), /评测(并列)?第\s*1/)
      assert.match(await report.innerText(), /实际领域份额/)
      assert.match(await l('.report-kpis').innerText(), style === 'skip' ? /综合分变化/ : /当前综合分/)
      await c('.review-link')
      const replay = l('input[aria-label="回放报价"]')
      const initialPrice = await replay.inputValue()
      assert.doesNotMatch(await l('.trial-impact').innerText(), /→/)
      await c('.compare-price')
      assert.notEqual(await replay.inputValue(), initialPrice)
      if (style === 'normal') {
        assert.equal(await replay.inputValue(), '8')
        assert.match(await l('.trial-impact').innerText(), /30\.2% → 48\.5%/)
        assert.match(await l('.trial-impact').innerText(), /10\.4 → 16\.7 万/)
        assert.match(await l('.trial-impact').innerText(), /分红前营业利润/)
        assert.match(await l('.trial-board').innerText(), /第 1 名/)
        assert.match(await l('.share-comparison').innerText(), /48\.5%[\s\S]*30\.2%/)
      }
      assert.ok(await l('.report-modal .modal-content').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
      await shot('pricing-replay')
      await btn(/还原 ¥/)
      assert.equal(await replay.inputValue(), initialPrice)
      await btn('经营明细')
      assert.match(await l('.cash-bridge').innerText(), /资金净变化/)
      await btn(/竞争动态/)
      await btn('本轮要闻')
      assert.deepEqual(await data(), snap)
      if (style === 'normal') {
        await btn('领域复盘')
        await c('.compare-price')
        await btn('去市场定价')
        assert.equal(await l('.price-editor input[type=range]').inputValue(), '8')
        assert.match(await l('.price-impact').innerText(), /32\.1% → 49\.6%/)
        assert.match(await l('.price-impact').innerText(), /预计\s*产品贡献\s*5\.9M → 5\.7M/)
        assert.doesNotMatch(await l('.price-impact').innerText(), /营业利润/)
        assert.deepEqual((await data()).orders, snap.orders)
      } else await c('dialog .modal-actions .primary')
      await step(5)
      if (style === 'normal') {
        assert.match(await l('.lesson-text').innerText(), /试算价 ¥8（未调价）/)
        assert.doesNotMatch(await l('.quote-guide').innerText(), /试试.*¥8/)
      } else await next()
      await next()
      const slider = l('.price-editor input[type=range]')
      const target = style === 'normal' ? l('.price-editor > .primary.lesson-target') : slider
      assert.ok(await target.evaluate((e) => e === document.activeElement))
      const old = +(await slider.inputValue())
      await slider.press(old > 3 ? 'ArrowLeft' : 'ArrowRight')
      if (style === 'normal') {
        await btn('恢复报价')
        await next()
        assert.ok(await l('.keep-price.lesson-target').evaluate(e => e === document.activeElement))
      }
      await shot('pricing')
      assert.equal(await l('.price-editor > .primary .ap-cost').count(), 0)
      if (style === 'open') await btn(/确认调价/)
      else await btn(/沿用原价/)
      await step(6)
      assert.equal(
        (await data()).orders.some((a) => a.kind === 'price'),
        style === 'open'
      )
      await next()
      await l('dialog .goal-details .tabs button')
        .nth(style === 'open' ? 2 : 1)
        .click()
      assert.match(await l('.goal-details').innerText(), /下一步/)
      assert.doesNotMatch(await l('.goal-details').innerText(), /提前立项|验收|退还/)
      await btn(/追踪.*胜利/)
      await step(6)
      await next()
      await l('dialog.training-result').waitFor()
      assert.match(await l('.training-result').innerText(), /产品贡献[\s\S]*已追踪(商业|生态)胜利/)
      assert.doesNotMatch(await l('.training-result').innerText(), /下一轮练习|下一步|预计份额/)
      assert.equal(await l('.training-result .modal-actions button').count(), 2)
      await shot('result')
      if (style === 'open') {
        await p.evaluate(() => localStorage.setItem('neural-tide:v1:stars', JSON.stringify({ 0: 3, 3: 1 })))
        await btn('挑战 6 轮入门局')
        assert.match(await l('.episodes nav .on').innerText(), /对话窗口/)
        assert.equal(await l('.episodes nav .on .earned').count(), 1)
        await p.keyboard.press('Escape')
      } else await btn('继续经营')
      assert.equal((await data()).lesson.state, 'complete')
      assert.equal(JSON.parse(await key('settings')).coach, false)
      assert.equal(await l('.lesson-card').count(), 0)
      assert.equal(await key('save-0'), existing)
      await btn('菜单')
      await btn('返回主菜单')
      await c('dialog .modal-actions .primary')
      await btn('新手指导')
      await c('dialog.training-menu .modal-actions .primary')
      assert.equal(await l('.lesson-card').count(), 0)
      await l('.campus').waitFor()
      assert.equal((await data()).lesson.goal, style === 'open' ? 'eco' : 'market')
      assert.equal(await key('save-0'), existing)
      await btn('菜单')
      await btn('上轮简报')
      await c('.review-link')
      assert.equal(await replay.inputValue(), initialPrice)
      await p.keyboard.press('Escape')
      await c('.end-turn')
      await btn('确认结束')
      await l('dialog.report-modal').waitFor()
      assert.match(await l('dialog.report-modal').innerText(), /实战练习/)
      assert.match(await l('.report-kpis').innerText(), /综合分变化/)
      assert.equal(await key('save-0'), existing)
      await p.reload()
      await btn('新手指导')
      await btn('重新开始')
      await btn('保留进度')
      await btn('重新开始')
      await btn('确认重开')
      await step(1)
      assert.deepEqual((await data()).orders, [])
      assert.equal((await data()).lesson.goal, undefined)
      assert.equal(await key('save-0'), existing)
      console.log(
        'ok',
        width,
        height,
        style,
        'shares',
        snap.game.companies[0].sales[0].share,
        'profit',
        snap.game.reports[0].profit
      )
    } catch (e) {
      await shot('ERROR')
      console.log('Failed at', width, height, (await l('body').innerText()).slice(-520))
      throw e
    } finally {
      await p.close()
    }
  }
  try {
    await test(1280, 692, 'normal')
    await test(390, 844, 'open')
    await test(960, 540, 'skip')
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
