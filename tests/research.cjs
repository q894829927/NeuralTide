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
  page.setDefaultTimeout(4500)
  page.on('pageerror', (e) => errors.push(e))
  const l = (s) => page.locator(s)
  const c = (s) => l(s).first().click()
  const data = () => page.evaluate(() => JSON.parse(localStorage.getItem('neural-tide:v1:save-0')))
  const switchPart = (i) => l('.tree-switch button').nth(i).click()
  const tech = async (id) => {
    if (await l('.branch-switch').isVisible()) await l('.branch-switch button').nth(+id[0]).click()
    await c('[data-tech="' + id + '"]')
  }
  const shot = async (label) => {
    if (!process.env.NT_SHOTS) return
    await page.mouse.move(2, 2)
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({
      path: path.join(process.env.NT_SHOTS, 'research-' + label + '.png'),
      animations: 'disabled',
      style: '.toast{opacity:0}',
    })
  }
  const verify = async (w, h, mode) => {
    await page.setViewportSize({ width: w, height: h })
    await page.evaluate(() => document.fonts.ready)
    const fit = await page.evaluate(() => {
      const r = document.querySelector('.research-page')
      const grid = r.querySelector('.tech-scroll')
      const panel = r.querySelector('.tech-inspector')
      const tree = r.querySelector('.tech-grid')
      const rect = (s) => r.querySelector(s).getBoundingClientRect()
      const treeBox = rect('.tech-grid'), detailsBox = rect('.tech-inspector')
      const chips = [
        ...r.querySelectorAll(
          '.tech-node .spread,.requirement,.req-link,.tech-node b,.tech-actions button,.tree-switch button,.branch-switch button'
        ),
      ].filter((e) => e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1)
      return {
        rowCount: [...r.querySelectorAll('.tech-node')].filter((e) => e.offsetWidth).length,
        offset: r.scrollTop,
        wide: r.scrollWidth - r.clientWidth,
        over: r.scrollHeight - r.clientHeight,
        gridH: grid.scrollHeight - grid.clientHeight,
        gridW: grid.scrollWidth - grid.clientWidth,
        drawer: detailsBox.left >= treeBox.right - 1,
        // A right-hand drawer can share the tree's Y range. Check for intersection on both axes.
        collision: Math.round(Math.min(
          Math.min(treeBox.right, detailsBox.right) - Math.max(treeBox.left, detailsBox.left),
          Math.min(treeBox.bottom, detailsBox.bottom) - Math.max(treeBox.top, detailsBox.top)
        )),
        footer: Math.round(panel.getBoundingClientRect().bottom - innerHeight),
        gridSpace: grid.clientHeight - tree.offsetHeight,
        cut: chips.map((el) => el.innerText.slice(0, 16)),
      }
    })
    console.log(mode, w, h, JSON.stringify(fit))
    if (
      fit.wide > 1 ||
      fit.gridH > 1 ||
      (fit.gridW > 1 && (mode !== 'all' || w >= 1180)) ||
      fit.collision > 0 ||
      (w >= 1200 && h >= 690 && !fit.drawer) ||
      fit.cut.length ||
      (w >= 851 && h >= 690 && fit.over > 1)
    )
      errors.push([w, h, mode, fit])
    if ([1280, 1440, 1195, 390, 320, 1792, 960, 1152, 854].includes(w)) await shot(mode + '-' + w + '-' + h)
  }
  try {
    await page.goto(pathToFileURL(path.resolve(__dirname, '../dist/site/index.html')).href)
    await page.getByRole('button', { name: '单人游戏' }).click()
    for (const [i, v] of ['8', 'easy', '1'].entries()) await l('.setup-right select').nth(i).selectOption(v)
    await l('.setup-body .mono').last().fill('AURORA4')
    await c('.setup-footer .primary')
    await c('[data-page="research"]')
    await switchPart(0)
    await tech('0.1')
    assert.equal(await l('.tech-actions .primary').isDisabled(), true)
    await c('.tech-actions .link')
    assert.equal(await l('.research-discounts .hint-trigger').first().innerText(), '科研折扣 0%')
    await c('.tech-actions .primary')
    assert.equal((await data()).orders[0].tech, '0.0')
    await tech('0.1')
    assert.match(await l('.tech-actions').innerText(), /12 \/ 10 点科研/)
    assert.equal(await l('.research-discounts .hint-trigger').first().innerText(), '科研折扣 15%')
    assert.equal(await l('.tech-actions .primary').isEnabled(), true)
    assert.doesNotMatch(await l('.tree-page').innerText(), /20\d\d|年开放/)
    for (const [w, h] of [
      [1280, 692],
      [1195, 936],
      [1792, 1404],
      [960, 540],
    ])
      await verify(w, h, 'ready')
    await page.setViewportSize({ width: 1280, height: 692 })
    await switchPart(2)
    await shot('direct')
    await c('.tech-actions .primary')
    const game = await data()
    assert.deepEqual(
      game.orders.map((x) => x.tech),
      ['0.0', '0.1']
    )
    assert.equal(game.game.turn, 0)
    assert.equal(game.game.companies.length, 8)
    assert.match(await l('.metric-1').innerText(), /2/)
    await shot('advanced')
    await switchPart(2)
    await tech('0.1')
    await shot('example')
    await switchPart(1)
    await tech('0.5')
    assert.match(await l('.metric-needs').innerText(), /且/)
    assert.match(await l('.tech-prereqs').innerText(), /序列编码/)
    await c('.watch-toggle')
    assert.match(await l('.watch-link').innerText(), /图文对齐/)
    assert.equal(await l('[data-watched]').getAttribute('data-tech'), '0.5')
    await c('.research-more')
    await l('.study-requirements').waitFor()
    assert.equal(await l('.study-reading a').getAttribute('href'), 'https://arxiv.org/abs/2103.00020')
    assert.equal(
      await l('.study-requirements .modal-content').evaluate((e) => e.scrollHeight - e.clientHeight),
      0
    )
    await shot('conditions')
    const modalFit = async (name, expectFit = true) => {
      const el = l(name + ' .modal-content')
      const result = await el.evaluate((x) => ({
        wide: x.scrollWidth - x.clientWidth,
        over: x.scrollHeight - x.clientHeight,
        cut: [...x.querySelectorAll('button,b,small')]
          .filter((n) => n.offsetWidth > 0 && n.scrollWidth > n.clientWidth + 1)
          .map((n) => n.innerText.slice(0, 20)),
      }))
      assert.equal(result.wide, 0)
      if (expectFit) assert.equal(result.over, 0)
      assert.deepEqual(result.cut, [])
    }
    await modalFit('.study-requirements')
    await c('.study-requirements .compare-paths')
    assert.equal(await l('.study-path').count(), 2)
    assert.equal(await l('.study-path').first().locator('.path-step').count(), 5)
    assert.match(await l('.study-path').first().innerText(), /5 步 · 80 点科研/)
    assert.match(await l('.study-path').last().innerText(), /6 步 · 89 点科研/)
    await shot('paths')
    await modalFit('.study-comparison')
    for (const [width, height] of [
      [390, 844],
      [320, 568],
      [960, 540],
      [1195, 936],
    ]) {
      await page.setViewportSize({ width, height })
      await modalFit('.study-comparison', width >= 1152)
      if (width === 390 || width === 320) {
        await l('.path-toggle button').last().click()
        assert.equal(await l('.study-path:visible .path-step').count(), 6)
        await shot('compare-' + width)
        await l('.path-toggle button').first().click()
        assert.equal(await l('.study-path:visible .path-step').count(), 5)
      }
      await c('.study-comparison .modal-actions .link')
      await modalFit('.study-requirements', width >= 1152)
      if (width === 390 || width === 320) await shot('requirements-' + width)
      await c('.study-requirements .compare-paths')
    }
    await page.setViewportSize({ width: 1280, height: 692 })
    await c('.study-comparison [data-step="1.3"]')
    assert.equal(await l('.tech-node.chosen').getAttribute('data-tech'), '1.3')
    await c('.watch-link')
    await l('.tech-node.chosen[data-tech="0.5"]').waitFor()
    assert.equal(await l('.tech-node.chosen').getAttribute('data-tech'), '0.5')
    await switchPart(0)
    await tech('4.4')
    await c('.tech-actions .compare-paths')
    assert.match(await l('.study-path').last().innerText(), /7 步 · 95 点科研/)
    await shot('rag')
    await page.keyboard.press('Escape')
    await c('.watch-link')
    await l('.tech-node.chosen[data-tech="0.5"]').waitFor()
    assert.equal((await data()).orders.length, 2)
    const sizes = [
      [1920, 1080],
      [1792, 1404],
      [1536, 864],
      [1440, 900],
      [1366, 768],
      [1280, 692],
      [1195, 936],
      [1152, 720],
      [1024, 768],
      [960, 540],
      [854, 480],
      [768, 600],
      [700, 780],
      [390, 844],
      [360, 640],
      [320, 568],
    ]
    for (const [w, h] of sizes) await verify(w, h, 'front')
    await page.setViewportSize({ width: 1536, height: 864 })
    await switchPart(2)
    assert.equal(await l('.tech-grid .tech-node').count(), 50)
    await l('.research-map .bridge-cost').first().waitFor()
    assert.match(await l('.research-map .bridge-cost').first().textContent(), /\+12%/)
    assert.ok(await l('.research-map .direct path').count())
    assert.equal(await l('[data-required].dimmed').count(), 0)
    assert.ok(await l('.tech-node.dimmed').count())
    await l('.research-discounts .hint-trigger').first().hover()
    await l('.hint-panel[data-locked]').waitFor()
    await page.mouse.move(1, 1)
    await c('.hint-panel .hint-trigger')
    assert.equal(await l('.hint-panel:visible').count(), 2)
    assert.ok(await l('.hint-panel:visible').evaluateAll(([outer, inner]) => {
      const a = outer.getBoundingClientRect(), b = inner.getBoundingClientRect()
      return b.right <= a.left || b.left >= a.right || b.bottom <= a.top || b.top >= a.bottom
    }), '嵌套折扣说明不能挡住上一级明细')
    await page.keyboard.press('Escape')
    assert.equal(await l('.hint-panel:visible').count(), 1)
    await page.keyboard.press('Escape')
    assert.equal(await l('.hint-panel:visible').count(), 0)
    for (const [w, h] of sizes.slice(0, 8)) await verify(w, h, 'all')
    await page.setViewportSize({ width: 1280, height: 692 })
    await switchPart(1)
    await c('.research-more')
    await page.locator('.study-requirements .req-link').filter({ hasText: '序列编码' }).click()
    assert.equal(await l('.tech-node.chosen').getAttribute('data-tech'), '1.0')
    await switchPart(0)
    await tech('1.3')
    assert.match(await l('.tech-prereqs').innerText(), /注意力机制/)
    await c('.research-more')
    await c('.study-metric')
    await l('.studio').waitFor()
    await page.reload()
    await page.getByRole('button', { name: '继续经营' }).click()
    await c('.save-slot')
    await c('[data-page="research"]')
    assert.equal(await l('.tech-node.known').count(), 2)
    assert.equal(await l('.tech-node.chosen').getAttribute('data-tech'), '0.5')
    await tech('4.4')
    assert.match(await l('.tech-prereqs').innerText(), /注意力机制/)
    await c('.watch-link')
    await l('.tech-node.chosen[data-tech="0.5"]').waitFor()
    assert.equal(await l('.tech-node.chosen').getAttribute('data-tech'), '0.5')
    await c('.research-more')
    await l('.study-metric').first().click()
    await l('.watch-preview').waitFor()
    const progress = await l('.watch-preview').innerText()
    const values = Array.from(progress.matchAll(/→\s*(\d+)\s*\/\s*(\d+)/g), (v) => [+v[1], +v[2]])
    assert.equal(values.length, 2)
    assert.equal(values[0][1], 55)
    assert.equal(values[1][1], 43)
    assert.equal(await l('.model-page').evaluate((e) => e.scrollHeight - e.clientHeight), 0)
    await shot('watch-preview')
    await c('.launch')
    assert.equal((await data()).orders.length, 3)
    await c('.watch-link')
    await l('.tech-node.chosen[data-tech="0.5"]').waitFor()
    for (const [score, goal] of values)
      assert.ok((await l('.metric-needs').innerText()).includes(score + ' / ' + goal))
    await shot('watch-confirm')
    const record = async (prefix, name) => {
      await c('.research-more')
      await modalFit('.study-requirements')
      assert.deepEqual(await l('.study-proof').allTextContents(), Array(2).fill(prefix + ' · ' + name))
      assert.match(await l('.study-metric').last().innerText(), /还差 13/)
    }
    await record('本轮计划', (await data()).orders[2].design.name)
    await page.keyboard.press('Escape')
    await page.keyboard.press('Control+z')
    assert.equal((await data()).orders.length, 2)
    assert.match(await l('.metric-needs').innerText(), /0 \/ 55/)
    await c('.research-more')
    await l('.study-metric').first().click()
    await c('.launch')
    await c('.end-turn')
    await c('.report-modal .modal-actions .primary')
    await c('.watch-link')
    await l('.tech-node.chosen[data-tech="0.5"]').waitFor()
    const saved = await data()
    assert.equal(saved.game.turn, 1)
    assert.equal(saved.game.companies[0].models.length, 1)
    for (const [i, [score]] of values.entries())
      assert.equal(score, saved.game.companies[0].models[0].stat[i])
    await shot('watch-next')
    const name = saved.game.companies[0].models[0].name
    await record('2012 年', name)
    await shot('source')
    await page.setViewportSize({ width: 390, height: 844 })
    await modalFit('.study-requirements', false)
    await page.keyboard.press('Escape')
    await page.setViewportSize({ width: 1280, height: 692 })
    await l('.dock nav button').nth(4).click()
    await l('.page-head .tabs button').nth(1).click()
    await l('.market-page').getByRole('button', { name: /下架/ }).first().click()
    await c('.watch-link')
    await l('.tech-node.chosen[data-tech="0.5"]').waitFor()
    await record('已下架', name)
    await page.keyboard.press('Escape')
    await page.keyboard.press('Control+z')
    await record('2012 年', name)
    await page.keyboard.press('Escape')
    await c('.watch-clear')
    assert.equal(await l('.watch-tech').count(), 0)
    assert.equal(await l('[data-watched]').count(), 0)

    // 按指南从第二年接着玩。两款不同的产品提供两项能力，研究所在下一轮开始提供科研。
    const action = async (name) => {
      await page.getByRole('button', { name }).first().click()
    }
    const learn = async (slot, cost, balance) => {
      await c('[data-page="research"]')
      await switchPart(slot === '0.5' ? 1 : 0)
      await tech(slot)
      const budget = await l('.tech-actions').innerText()
      assert.ok(budget.includes(balance + ' / ' + cost + ' 点科研'), slot + ' ' + budget)
      if (slot === '0.5') {
        assert.equal(await l('.metric-needs .met').count(), 2)
        assert.equal(await l('.tech-actions .primary').isEnabled(), true)
        await switchPart(2)
        await shot('unlocked')
      }
      await c('.tech-actions .primary')
      assert.equal((await data()).orders.at(-1).tech, slot)
    }
    const facility = async (lab = false) => {
      await c('[data-page="research"]')
      await l('.page-head .tabs button').nth(1).click()
      await action(lab ? /扩建研究所/ : /投入 7M/)
    }
    const nextTurn = async (n) => {
      assert.equal((await data()).orders.length, 3)
      await c('.end-turn')
      if (await page.getByRole('button', { name: '确认结束' }).isVisible()) await action('确认结束')
      await c('.report-modal .modal-actions .primary')
      assert.equal((await data()).game.turn, n)
    }
    await c('.watch-toggle')
    await learn('1.0', 6, 8)
    await c('.watch-link')
    await l('.tech-node.chosen[data-tech="0.5"]').waitFor()
    await c('.research-more')
    await l('.study-metric').last().click()
    await l('.watch-preview').waitFor()
    assert.match(await l('.watch-preview').innerText(), /30 → 66 \/ 43/)
    await c('.launch')
    await c('.watch-link')
    await l('.tech-node.chosen[data-tech="0.5"]').waitFor()
    await c('.research-more')
    await modalFit('.study-requirements')
    assert.deepEqual(await l('.study-proof').allTextContents(), [
      '2012 年 · OpenAI Vision',
      '本轮计划 · OpenAI Chat',
    ])
    assert.equal(await l('.study-metric .mint').count(), 2)
    await shot('split')
    await page.keyboard.press('Escape')
    await facility(true)
    await nextTurn(2)
    await facility()
    await learn('0.2.1', 14, 20)
    await facility(true)
    await nextTurn(3)
    await facility()
    await learn('0.3', 10, 26)
    await c('.metric-0')
    await action(/承接技术咨询/)
    await nextTurn(4)
    await facility()
    await learn('0.4', 20, 42)
    await learn('0.5', 14, 22)
    await nextTurn(5)
    const learned = (await data()).game.companies[0].techs
    assert.ok(learned.includes('0.5'))
    console.log('2016 年完成图文对齐，双型号与连续研究通过', learned)
    console.log('追踪研究，预览、发布、撤销、读档和下轮结算通过', values)
    assert.deepEqual(errors, [])
  } catch (e) {
    await shot('ERROR')
    throw e
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
