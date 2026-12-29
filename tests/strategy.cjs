// 独立 Chromium 配置读档，所有操作经正式控件提交。
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright-core')
const { newMatch, resolve } = require('../src/game/engine.ts')
const { startEpisode } = require('../src/game/scenarioStart.ts')
const { WINDOW } = require('../src/game/episodes.ts')
const { botOrders } = require('../src/game/bot.ts')
const { cardInquiries, bounds, cardTerms, buyersMarket, budgetFor, GPU_PREMIUM, GPU_RESEARCH } = require('../src/game/gpu.ts')
const { createRound, DECISIONS } = require('../src/game/world.ts')
const { FACTIONS, STANDARD, TALENTS } = require('../src/game/catalog.ts')
const { fastTarget, projectFee, template, buildModel, forecast } = require('../src/game/economy.ts')
const { feedback } = require('../src/game/products.ts')
const { preview, tenderScore } = require('../src/game/plan.ts')
const { reserveBid } = require('../src/game/recruitment.ts')
const { firstTurnOf, lengthOf, yearOf } = require('../src/game/history.ts')
const { yearEntry } = require('../src/game/future.ts')
const key = 'neural-tide:v1:save-0'

function middle() {
  let g = newMatch(
    { ...STANDARD, golden: true, speed: 1, seed: 'harbor', seats: 4 },
    [0, 3, 1, 4].map((faction, i) => ({ name: FACTIONS[faction].name, faction, bot: i !== 0 }))
  )
  while (g.turn < 9)
    g = resolve(
      g,
      g.companies.map(() => [])
    )
  const [me, nvidia, deepmind] = g.companies
  me.cash = 660
  me.science = 122
  me.rep = 60
  me.techs.push(
    g.available.find((t) => t.startsWith('3.2')),
    g.available.find((t) => t.startsWith('1.7'))
  )
  me.models[0].reach = 340
  me.models[0].price = 17
  me.team = [{ talent: 0, end: g.turn + 1 }]
  me.votes = 3
  me.sectorsAudited = [1, 3, 4]
  me.civic = fastTarget(g, 'civic')
  deepmind.project.tech = 1
  deepmind.team = [{ talent: 2, end: g.turn + 2 }]
  nvidia.stock = { generation: 1, use: 'training', to: 0, cost: 15, quantity: 1, price: 21, turn: g.turn - 1 }
  g.offers = [{ from: 1, to: 0, deal: 'cloud', bonus: 6, end: g.turn + 1 }]
  g.recruiting = [{ talent: 0, owner: 0, bidder: 3, amount: reserveBid(0), turn: g.turn - 1 }]
  g.relations = [
    { a: 0, b: 2, until: 0, status: 'neutral', pending: { kind: 'friend', from: 2, turn: g.turn - 1 } },
  ]
  g.env = createRound(g)
  g.env.decision = 0
  g.env.ballot = ['balance', 'review', 'buffer']
  g.industry.phase = 'bubble'
  return g
}

async function run() {
  const browser = await chromium.launch({
    channel: process.env.NT_CHANNEL || 'chrome',
    headless: true,
    args: ['--disable-gpu'],
  })
  try {
    const p = await browser.newPage({
      locale: 'zh-CN',
      viewport: { width: 1280, height: 692 },
      reducedMotion: 'reduce',
    })
    const errors = []
    p.on('pageerror', (err) => {
      errors.push(err)
      console.error(err.message)
    })
    p.setDefaultTimeout(12000)
    const l = (s) => p.locator(s)
    const btn = (name) => p.getByRole('button', { name, exact: typeof name === 'string' }).first()
    const get = () => p.evaluate((key) => JSON.parse(localStorage.getItem(key)), key)
    const checkHelp = async (name, expected) => {
      await btn(name).click()
      const panel = l('.hint-panel:popover-open').last()
      assert.match(await panel.innerText(), expected)
      await p.keyboard.press('Escape')
      await panel.waitFor({state:'hidden'})
    }
    const save = async (game, orders = []) => {
      await p.evaluate(
        ({ key, game, orders }) =>
          localStorage.setItem(key, JSON.stringify({ at: Date.now(), slot: 0, game, orders })),
        { key, game, orders }
      )
      await p.reload()
      await btn('继续经营').click()
      await l('.save-slot').first().click()
    }
    const nav = async (name) => l('[data-page="' + name + '"]').click()
    const shot = async (name) => {
      await p.evaluate(() => document.fonts.ready)
      if (process.env.NT_SHOTS)
        await p.screenshot({
          path: path.join(process.env.NT_SHOTS, 'strategy-' + name + '.png'),
          animations: 'disabled',
        })
    }
    const fit = async (selector, label) => {
      const overflow = await l(selector)
        .first()
        .evaluate((el) =>
          Math.max(document.documentElement.scrollWidth - innerWidth, el.scrollWidth - el.clientWidth)
        )
      assert.ok(overflow <= 1, label + ' 横向超出 ' + overflow + 'px')
    }
    await p.goto(pathToFileURL(path.join(__dirname, '../dist/site/index.html')).href)
    await btn('单人游戏').click()
    await p.getByLabel(/游戏节奏/).selectOption('4')
    await shot('golden')
    await l('.setup-footer .primary').click()
    await l('.campus').waitFor()
    const start = (await get()).game
    assert.equal(yearOf(start), 2020)
    assert.equal(start.companies[0].models.length, 1)
    assert.equal(start.companies[0].techs.length, 10)
    await btn('菜单').click()
    await btn('产业档案').click()
    assert.equal(await l('dialog .feature-title strong').innerText(), '2020')
    assert.equal(await btn('下一年').isDisabled(), true)
    await p.keyboard.press('Escape')
    await nav('industry')
    const ages = l('.ages button')
    assert.deepEqual(await ages.locator('span').allInnerTexts(), ['2012', '2015', '2018'])
    for (const year of [2012, 2015, 2018]) {
      await ages.filter({ hasText: String(year) }).click()
      const entry = l('dialog .library-main')
      assert.equal(await entry.locator('.feature-title strong').innerText(), String(year))
      assert.equal(await entry.locator('p').first().innerText(), yearEntry(year)[1])
      assert.equal(await l('dialog .library-menu strong').last().innerText(), '2020')
      await p.keyboard.press('Escape')
    }
    await btn('本年纪事').click()
    assert.match(await l('dialog').innerText(), /2020[\s\S]*GPT-3/)
    await p.keyboard.press('Escape')
    for (const [faction, rate, pivot] of [[0, 70], [10, 75], [19, 55], [0, 80, 1]]) {
      const company = { name: FACTIONS[faction].name, faction, bot: false }
      const trial = newMatch({ ...STANDARD, seed: 'trial-price', seats: 4 }, [company])
      if (pivot !== undefined) trial.companies[0].pivot = pivot
      await save(trial)
      await nav('market')
      assert.equal(await l('.sector-history').count(), 0)
      assert.equal(await l('.tabs .quiet').count(), 1)
      await btn('专项计划').click()
      const description = await l('.program-page section p').first().innerText()
      assert.ok(description.includes('按报价的 ' + rate + '% 收费'), description)
      assert.match(description, /更容易吸引用户。每次服务的成本不变/)
      assert.doesNotMatch(description, /平均实收|服务成本照付|每次使用平均|独占本领域/)
      assert.ok((await l('.program-page section').first().innerText()).includes('报价 ¥10，开启后每次收 ¥' + rate / 10))
      if (faction === 0) await checkHelp('公开体验规则', /品牌值提高 6 点.*下轮的需求增加 15%/)
    }
    // 未开放的页签仍可操作，进入后只给出条件和有效的跳转。
    await nav('campus')
    await btn('城市网络').click()
    assert.match(await l('.empty').innerText(), /2016 年开放/)
    await nav('resources')
    await l('.centers summary').press('Space')
    assert.equal(await l('.centers [data-center]:visible').count(), 4)
    assert.equal(await l('dialog[open]').count(), 0)
    await btn(/显卡市场/).click()
    await btn(/显卡供应/).click()
    assert.match(await l('.dealer-progress').innerText(), /自建集群 1 \/ 3/)
    assert.equal(await l('.supply-columns').count(), 0)
    await btn('研究技术').click()
    assert.match(await l('.tech-node.chosen').getAttribute('data-tech'), /^3\./)
    await btn('前沿研究').click()
    assert.match(await l('.empty').innerText(), /第 6 次变革解锁/)
    await l('.empty button').click()
    await btn('AGI 试验').press('Enter')
    assert.match(await l('.empty').innerText(), /第 6 次变革解锁/)

    // 合同要求仅随本次设计带入，切换方案、模式和领域时按当前模型核对。
    const quick = newMatch({ ...STANDARD, seed: 'LOW', seats: 2 }, [{ faction: 0, name: 'OpenAI', bot: false }])
    quick.companies[0].cash = 600
    Object.assign(quick.env.tenders[0], { sector: 1, threshold: 36, client: '问路地图', bonus: 'private' })
    await save(quick)
    await nav('business')
    await l('.contract').first().getByRole('button', { name: /前往设计/ }).click()
    assert.match(await l('.studio-summary').innerText(), /问路地图 · 偏好私有部署/)
    assert.match(await l('.tender-target').innerText(), /采购要求 36\s*还差 0\.1 分/)
    await btn('选用冲击评测').click()
    assert.match(await l('.tender-target').innerText(), /采购要求 36/)
    assert.doesNotMatch(await l('.tender-target').innerText(), /还差|评测达标/)
    assert.ok(Number(await l('.score-pair strong').first().innerText()) >= 36)
    await btn('专家微调').click()
    assert.ok(await l('.tender-target').isVisible())
    await btn('快速配置').click()
    await l('.sector-rail button').first().click()
    assert.match(await l('.score-pair').innerText(), /行业基线/)
    assert.equal((await get()).orders.length, 0)
    await l('button.launch').click()
    await l('.market-page').waitFor()
    assert.equal(await l('.market-board .share-bar').count(), 0)
    assert.match(await l('.market-board').innerText(), /本轮拟发布[\s\S]*待发布/)
    assert.doesNotMatch(await l('.price-impact').innerText(), /→|0 个百分点/)
    const firstQuote = l('input[aria-label="调整报价"]')
    await firstQuote.press('Home')
    assert.match(await l('.price-impact').innerText(), /→/)
    await btn('恢复报价').click()
    assert.doesNotMatch(await l('.price-impact').innerText(), /→/)
    await shot('pending-market')
    // 从第二份合同进入，发布后仍需亲自选择让价和投标。交付期和只剩一点行动时不承诺可投标。
    const procurement = structuredClone(quick)
    Object.assign(procurement.env.tenders[1], { sector: 1, threshold: 30, client: '明湖图书馆', reward: 22 })
    const fromSecond = async (orders = []) => {
      await save(procurement, orders)
      await nav('business')
      await l('.contract').nth(1).getByRole('button', { name: /前往设计/ }).click()
      return l('.tender-target').innerText()
    }
    assert.match(await fromSecond(), /暂无已知对手 · 中标收 22M/)
    await shot('tender-design')
    await l('button.launch').click()
    await l('.contract[aria-current]:focus').waitFor()
    assert.equal(await l('.contract[aria-current]').getAttribute('aria-label'), '明湖图书馆')
    assert.match(await l('.tender-guide').innerText(), /中标后，下轮自动交付订单，不能投标。/)
    assert.match(await l('.contract[aria-current]').innerText(), /已安排发布/)
    assert.equal(await l('.toast:visible').count(), 0)
    assert.deepEqual((await get()).orders.map(a => a.kind), ['launch'])
    await shot('tender-return')
    await l('.contract[aria-current] .act').click()
    assert.equal((await get()).orders.at(-1).id, 1)
    // 以实际排入的版本作基准。持平不算反超，预演也不能替玩家选让价。
    const proposed = preview(procurement, 0, [(await get()).orders[0]]).me
    const quoteScore = c => tenderScore(procurement, c, procurement.env.tenders[1], 0).value
    const peer = procurement.companies[1]
    peer.models = [buildModel(procurement, peer, template(procurement, peer, 1), 0)]
    for (const [lead, message] of [[1, '预计领先 1 分'], [0, '预计持平'], [-4.2, '让价 20% 可反超 · 中标收 18M'],
      [-12.6, '让价 30% 持平'], [-16, '让价 30% 仍落后 3.4 分 · 中标收 15M']]) {
      peer.models[0].quality += quoteScore(proposed) - quoteScore(peer) - lead
      assert.ok((await fromSecond()).includes(message), message)
    }
    await l('button.launch').click()
    assert.equal(await l('.contract[aria-current] .discount .on').innerText(), '0%')
    await l('.contract[aria-current] .discount button').last().click()
    assert.equal(await l('.contract[aria-current] .tender-outlook b').innerText(), '落后 3.4 分')
    assert.deepEqual((await get()).orders.map(a => a.kind), ['launch'])
    assert.equal(await l('.contract[aria-current]').getByRole('button', { name: '改进模型' }).count(), 0)
    // 老款已过线但最高让价仍追不上。换代沿用原合同，不带入试探过的让价。
    const repeatBid = resolve(procurement, [(await get()).orders, []])
    repeatBid.env.tenders[1] = procurement.env.tenders[1]
    repeatBid.companies[1].models[0].quality += 15
    await save(repeatBid)
    await nav('business')
    const secondContract = l('.contract').nth(1)
    await secondContract.locator('.discount button').last().click()
    await secondContract.getByRole('button', { name: '改进模型' }).click()
    assert.match(await l('.studio-summary').innerText(), /明湖图书馆/)
    assert.match(await l('.tender-target').innerText(), /中标收 15M/)
    await l('button.launch').click()
    await l('.contract[aria-current]:focus').waitFor()
    assert.equal(await secondContract.getAttribute('aria-label'), '明湖图书馆')
    assert.equal(await secondContract.locator('.discount .on').innerText(), '0%')
    assert.deepEqual((await get()).orders.map(a => a.kind), ['launch'])
    assert.match(await fromSecond([{ kind: 'study' }, { kind: 'consult' }]), /本轮行动不足/)
    procurement.companies[0].nextBid = procurement.turn + 1
    assert.match(await fromSecond(), /交付中，暂停投标/)
    const lowScience = structuredClone(quick)
    lowScience.companies[0].science = 0
    await save(lowScience)
    await nav('research')
    await l('.tech-node[data-tech="0.0"]').click()
    assert.match(await l('.tech-actions .act.minor').innerText(), /科研 \+10 · 7M/)
    await l('.tech-actions .act.minor').click()
    assert.equal((await get()).orders.at(-1).kind, 'study')
    await nav('industry')
    assert.match(await l('.front-cards .act').first().innerText(), /专项攻关 · 我的贡献 \+14/)
    await l('.front-cards .act').first().click()
    assert.match(await l('.front-cards .contribution').first().innerText(), /\+14 计划/)
    // 分红使产品贡献与营业利润增量不同时，两种口径都应保留。
    const financed = structuredClone(quick)
    financed.companies[0].equity = 30
    await save(financed)
    await nav('model')
    await l('.sector-rail button').nth(1).click()
    assert.match(await l('.estimate').innerText(), /营业利润变化/)
    assert.match(await l('.payback').innerText(), /产品贡献/)
    // 同轮有新品，投标和竞聘也须直接显示。结果来自真实结算，展开动态不能重复或改写记录。
    const receipt = structuredClone(quick)
    Object.assign(receipt.env.tenders[1], { sector: 1, threshold: 1, client: '明湖图书馆' })
    receipt.companies[1].cash = 500
    const specialist = receipt.env.talent[0]
    const tenderActions = (id) => [
      { kind: 'launch', design: template(receipt, receipt.companies[id], 1, id, 0, 'api') },
      { kind: 'tender', id: 1, discount: id ? 30 : 0 },
      { kind: 'bid', which: 'talent', target: specialist, amount: TALENTS[specialist].base + id * 5 },
    ]
    const outcomes = l('.report-results')
    const readReport = async (game) => {
      await save(game)
      await btn(/上轮资金净变化/).click()
      await l('.report-body').waitFor()
    }
    const hired = resolve(receipt, [tenderActions(0), []])
    await readReport(hired)
    assert.ok(await l('.premiere').isVisible())
    assert.match(await outcomes.innerText(), /签下[\s\S]*中标「明湖图书馆」\s*\+\d+M\s*商业分 \+5/)
    await shot('report-wins')
    await btn(/本轮动态/).click()
    assert.doesNotMatch(await l('#report-events').innerText(), /签下|明湖图书馆/)
    assert.deepEqual((await get()).game.reports[0].lines, hired.reports[0].lines)
    // 旧存档里的中标回执仍应进入经营结果，不能被挤到普通动态中。
    const legacy = structuredClone(hired)
    legacy.reports[0].lines.find(line => line.text.startsWith('中标「')).text =
      '拿下明湖图书馆的订单，实收 27M，并获得 5 点商业分。'
    await readReport(legacy)
    assert.match(await outcomes.innerText(), /拿下明湖图书馆的订单，实收 27M/)
    await readReport(resolve(receipt, [tenderActions(0), tenderActions(1)]))
    assert.match(await outcomes.innerText(), /你收回 [\d.]+M[\s\S]*将订单交给了 .*对方 .* 分，你方 .* 分/)
    await p.setViewportSize({ width: 390, height: 844 })
    await fit('.report-results', '手机竞标回执')
    await shot('report-losses')
    await p.setViewportSize({ width: 1280, height: 692 })
    // 当轮就有收入。回本期超过剩余轮数时，两项数值同时显示。
    const skip = game => resolve(game, game.companies.map(() => []))
    let practice = startEpisode(0)
    const firstModel = { kind: 'launch', design: template(practice, practice.companies[0], 4, 1, 0, 'api') }
    await save(practice, [firstModel, { kind: 'research', tech: '0.0' }, { kind: 'research', tech: '1.0' }])
    const challenge = l('.episode-goals')
    assert.equal(await l('.agenda .order').filter({ hasText: /科研 [−-]\d+/ }).count(), 2)
    assert.match(await challenge.innerText(), /0 \/ 32[\s\S]*已安排 2 项研究，技术分待结算/)
    assert.doesNotMatch(await challenge.innerText(), /去研究院/)
    await challenge.click()
    assert.match(await l('dialog').innerText(), /已安排 2 项研究，技术分待结算/)
    await p.keyboard.press('Escape')
    await p.keyboard.press('Control+z')
    assert.match(await challenge.innerText(), /已安排 1 项研究/)
    await p.keyboard.press('Control+z')
    assert.match(await challenge.innerText(), /去研究院/)
    assert.deepEqual((await get()).game.episode.progress, [0, 0, 0])
    while (practice.episode.elapsed < WINDOW - 2) practice = skip(practice)
    const checkPayback = async (game, sector, pattern) => {
      await save(game)
      await nav('model')
      await l('.sector-rail button').nth(sector).click()
      assert.match(await l('.payback').innerText(), pattern)
    }
    await checkPayback(practice, 1, /约 2 轮回本/)
    await checkPayback(skip(practice), 1, /约 2 轮回本[\s\S]*挑战剩 1 轮/)
    await btn('回本估算').click()
    assert.match(await l('.payback .hint-panel').innerText(), /含本轮还剩 1 轮.*约 2 轮/)
    await p.keyboard.press('Escape')
    let finalTurn = quick
    while (finalTurn.turn < lengthOf(finalTurn) - 1) finalTurn = skip(finalTurn)
    await checkPayback(finalTurn, 0, /本季剩 1 轮/)
    await checkHelp('回本估算', /本季难回本/)
    await save(quick)
    // 两次切换沿用草稿，盈亏结论来自实际报价，亏损入口保留全部操作。
    await nav('model')
    const quote = l('input[aria-label="发布报价"]')
    await l('.sector-rail button').nth(1).click()
    await btn('选用开源扩散').click()
    await l('.licensing button').first().click()
    await quote.press('Home')
    await quote.press('ArrowRight')
    assert.match(await l('.estimate').innerText(), /产品贡献\s*0M/)
    assert.match(await l('.payback').innerText(), /预计无法回本/)
    await checkHelp('回本估算', /收支持平/)
    await l('.sector-rail button').first().click()
    await btn('选用冲击评测').click()
    await l('.licensing button').first().click()
    await quote.press('Home')
    await p.getByLabel('模型名称').fill('自定义型号')
    await btn('专家微调').click()
    await btn('快速配置').click()
    assert.equal(await quote.inputValue(), '3')
    assert.equal(await p.getByLabel('模型名称').inputValue(), '自定义型号')
    assert.match(await l('.estimate').innerText(), /产品贡献\s*-[\d.]+M/)
    assert.doesNotMatch(await l('.payback').innerText(), /为负|建议调整/)
    await checkHelp('回本估算', /产品贡献为负.*调整报价或模型规模/)
    await btn('通用评测').click()
    assert.match(await l('.term .hint-panel:visible').innerText(), /按领域固定标准评分/)
    await p.keyboard.press('Escape')
    await l('button.launch').click()
    await l('.end-turn').click()
    await btn(/1 款产品预计亏损.*工业视觉.*查看亏损产品/).click()
    assert.match(await l('.portfolio-product').innerText(), /工业视觉[\s\S]*贡献 -/)
    await btn(/查看行情/).click()
    assert.equal(await l('.sector-rail .on b').innerText(), '工业视觉')
    await save(resolve(quick, [[], []]))
    await l('.end-turn').click()
    await btn(/当前无在售产品/).click()
    await l('.quick-plans').waitFor()
    // 在同一客户下比较四档规模，发布后沿用市场调价和回放报价控件。
    const sizes = newMatch({ ...STANDARD, seed: 'model-size-0', seats: 2 }, [{ faction: 0, name: 'OpenAI', bot: false }])
    sizes.companies[0].cash = 450
    await save(sizes)
    await nav('model')
    assert.equal(await l('.quick-plan').count(), 3)
    await l('.sector-rail button').nth(2).click()
    await btn('选用冲击评测').click()
    assert.equal(await l('input[aria-label="发布报价"]').inputValue(), '10')
    await btn('专家微调').click()
    await l('.sector-rail button').nth(2).click()
    for (let i = 0; i < 4; i++) {
      await l('.sizes button').nth(i).click()
      assert.equal(await l('.price-line [aria-label="旗舰报价"]').count(), Number(i === 3))
    }
    await l('.pick-recipe').click()
    assert.match(await l('.recipe-cards').innerText(), /跨国集团接受旗舰报价 ¥10/)
    await btn(/选用冲击评测/).click()
    assert.equal(await l('input[aria-label="发布报价"]').inputValue(), '10')
    await l('button.launch').click()
    assert.match(await l('.price-ruler .quote-ticks').innerText(), /旗舰价 ¥10/)
    await l('.end-turn').click()
    await btn('确认结束').click()
    await l('dialog .tabs').getByRole('button', { name: '领域复盘' }).click()
    assert.match(await l('.trial .quote-ticks').innerText(), /旗舰价 ¥10/)
    const replay = l('input[aria-label="回放报价"]')
    const replayShare = l('.trial-impact > div').first().locator('b')
    const atPremium = await replayShare.innerText()
    await replay.press('ArrowLeft')
    await replay.press('ArrowLeft')
    assert.equal(await replay.inputValue(), '8')
    assert.equal(await replayShare.innerText(), atPremium)
    await shot('flagship-trial')
    await btn('去市场定价').click()
    const quoted = l('input[aria-label="调整报价"]')
    assert.equal(await quoted.inputValue(), '8')
    assert.equal((await get()).orders.length, 0)
    await btn('确认调价至 ¥8').click()
    assert.equal((await get()).orders.at(-1).value, 8)
    await p.keyboard.press('Control+z')
    assert.equal(await quoted.inputValue(), '10')
    assert.equal((await get()).orders.length, 0)
    // 从 1.3 格式的空白存档进入，避免依赖调试菜单或页面内直接调用引擎。
    const companyGame = (faction, rival = 13) => newMatch(
      { ...STANDARD, seed: 'company-controls', seats: 2 },
      [faction, rival].map((f, id) => ({faction:f,name:FACTIONS[f].name,bot:!!id}))
    )
    // 这局到参考年 2015 仍未突破，首次变革在 2016 年才发生。
    let history = companyGame(0)
    while (yearOf(history) < 2015) history = resolve(history, [[], []])
    await save(history)
    await nav('industry')
    assert.deepEqual(await ages.locator('span').allInnerTexts(), ['2012'])
    while (yearOf(history) < 2016) history = resolve(history, [[], []])
    await save(history)
    await nav('industry')
    assert.deepEqual(await ages.locator('span').allInnerTexts(), ['2012', '2016'])
    await ages.last().click()
    assert.match(await l('dialog .library-main').innerText(), /2016[\s\S]*AlphaGo/)
    await p.keyboard.press('Escape')
    function product(faction, sector, license, fromRival = false) {
      const base = companyGame(faction)
      const id = Number(fromRival)
      const design = template(base,base.companies[id],sector,1,0,license)
      return resolve(base, base.companies.map(c => c.id === id ? [{kind:'launch',design}] : []))
    }
    // 从实际存档进入，用与完整对局相同的控件下单，再核对写入的计划。
    {
      const { act } = require('./controls.cjs')(p, 0)
      const { communityJobs } = require('../src/game/programs.ts')
      async function place(game, a) {
        const { orders } = await get()
        const expected = await act(a, game, orders)
        assert.deepEqual((await get()).orders, expected, a.kind)
        assert.equal(preview(game, 0, expected).error, undefined)
      }
      const partnership = companyGame(3)
      const ask = {kind:'propose',deal:'cloud',to:1}
      const pending = resolve(partnership, [[ask], []])
      const signed = resolve(pending, [[], [{kind:'accept',from:0}]])
      const renew = skip(signed)
      await p.setViewportSize({ width: 390, height: 844 })
      await save(renew)
      await place(renew, ask)
      assert.match(await l('.business-page').innerText(), /续约邀请已列入计划/)
      await fit('.business-page', '满期前续约')
      await p.keyboard.press('Control+z')
      assert.deepEqual((await get()).orders, [])
      const request = resolve(renew, [[], [{...ask, to:0}]])
      await save(request)
      await l('.inbox-bell').click()
      await fit('.inbox-panel', '待办中的续约')
      await l('.inbox-panel').getByRole('button', {name:/同意续约/}).click()
      assert.deepEqual((await get()).orders, [{kind:'accept', from:1}])
      await save(request)
      await place(request, {kind:'accept',from:1})
      assert.match(await l('.business-page').innerText(), /已接受 · 待结算/)
      await fit('.business-page', '伙伴页答复续约')
      await p.setViewportSize({ width: 1280, height: 692 })
      const nvidia = companyGame(3)
      const stock = resolve(nvidia, [[{kind:'supply',use:'training',to:-1,quantity:2,price:18}], []])
      stock.companies[0].pivot = 1
      await save(stock, [{kind:'host',units:1,rate:60}])
      await nav('resources')
      await l('.page-head .tabs button').nth(3).click()
      await l('[data-vendor="0"]').click()
      assert.equal(await l('.buy-card .ap-cost').count(), 0)
      await l('.buy-card').click()
      assert.equal(preview(stock, 0, (await get()).orders).ap, 2)

      const apple = product(19, 1, 'api')
      const phone = apple.companies[0]
      phone.pivot = 1
      phone.models[0].size = 0
      const server = buildModel(apple, phone, template(apple, phone, 3, 2, 0, 'api'))
      phone.models.push({ ...server, certified: true })
      phone.count++
      await save(apple)
      await place(apple, {kind:'privateCloud',sector:1})
      assert.match(await l('body').innerText(), /预留 1 点算力，额外留住上轮 15% 的客户。替代端侧续约的 10%/)
      await btn(/撤销端云协同/).click()
      assert.deepEqual((await get()).orders, [])

      // 在同一产品内经营，切换产品时只列本款可用的专项，改选仍占同一个名额。
      await p.setViewportSize({width:390,height:844})
      await save(apple)
      await nav('market')
      await btn(/我的产品/).click()
      const search = l('.portfolio-product[data-sector="1"]')
      const office = l('.portfolio-product[data-sector="3"]')
      await search.getByText('管理产品').click()
      await fit('.portfolio-settings', '单款产品管理')
      const settings = l('.portfolio-settings')
      assert.ok(await settings.locator('.price-editor').evaluate(el => el.clientWidth > 280))
      assert.equal(await settings.locator('.program-option').count(), 1)
      await search.getByRole('button', {name:/推广 3 轮/}).click()
      await search.locator('[data-program="free-1"] .act').click()
      const promote = {kind:'promote',sector:1}
      assert.deepEqual((await get()).orders, [promote,{kind:'program',sector:1,service:'free'}])
      await office.getByText('管理产品').click()
      assert.equal(await search.locator('.price-editor').count(), 0)
      assert.match(await settings.innerText(), /改选后将停止搜索助手的「免费体验」/)
      await office.locator('[data-program="priority-3"] .act').click()
      assert.deepEqual((await get()).orders, [promote,{kind:'program',sector:3,service:'priority'}])
      await p.keyboard.press('Control+z')
      assert.equal((await get()).orders.at(-1).sector, 1)
      await office.locator('input[aria-label="调整报价"]').press('End')
      await btn('确认调价至 ¥28').click()
      assert.deepEqual((await get()).orders.at(-1), {kind:'price',sector:3,value:28})
      await p.setViewportSize({width:1280,height:692})
      phone.pivot = 0
      await save(apple)
      await place(apple, {kind:'launch',design:{
        ...template(apple, phone, 2, 0, 0, 'api'),base:phone.models[0].id}})
      assert.equal(preview(apple, 0, (await get()).orders).ap, 3)

      const kimi = product(16, 4, 'api')
      const moon = kimi.companies[0]
      moon.pivot = 1
      moon.models[0].data = [0,1,5,2]
      moon.models.push(buildModel(kimi, moon, { ...template(kimi, moon, 1, 0, 0, 'api'),data:[0,6,2,0] }))
      moon.count++
      Object.assign(kimi.env.tenders[0], {sector:4,threshold:1})
      await save(kimi)
      await place(kimi, {kind:'swarm',sector:4})
      await nav('business')
      assert.ok(await l('.contract').first().locator('.bid-option input').isDisabled())
      await p.keyboard.press('Control+z')
      await place(kimi, {kind:'tender',id:0,discount:10,swarm:true})
      assert.equal(preview(kimi, 0, (await get()).orders).used, 3)

      const glm = companyGame(11)
      const z = glm.companies[0]
      z.pivot = 0
      z.operationBonus = 6
      await save(glm)
      await place(glm, {kind:'launch',design:{ ...template(glm, z, 4, 0, 0, 'api'),data:[0,4,2,2],operation:true }})
      assert.ok(preview(glm, 0, (await get()).orders).me.models[0].operation)

      const sector = communityJobs(apple)[0].sector
      const hub = product(15, sector, 'open')
      const hf = hub.companies[0]
      hf.pivot = 0
      hf.meetupCredit = true
      hf.opened[0].size = 0
      await p.setViewportSize({width:390,height:844})
      const fresh = companyGame(19)
      const api = resolve(fresh, [[{kind:'launch',design:template(fresh,fresh.companies[0],sector,0,0,'api')}],[]])
      await save(api)
      await nav('market')
      await btn('开发者社区').click()
      await fit('.program-page', 'API 参选预告')
      assert.match(await l('.program-page').innerText(), /本轮举办开发者日可参选/)
      await checkHelp('社区评选规则', /每场一次。1 个 \+6，2 个 \+8，3 个 \+10，4 个 \+11，5 个 \+11/)
      await btn(/举办活动/).click()
      assert.deepEqual((await get()).orders, [{kind:'meetup'}])
      assert.match(await l('.program-page .project-score').first().innerText(), /API.*开发者日/)
      await btn('撤销活动').click()
      assert.deepEqual((await get()).orders, [])
      assert.match(await l('.program-page').innerText(), /本轮举办开发者日可参选/)
      await place(api, {kind:'meetup'})
      assert.match(await l('body').innerText(), /本轮可送选 API.*API 入选，生态分 \+6（每场限一次）/)
      const connected = resolve(api, [[{kind:'meetup'}],[]])
      await save(connected)
      await nav('market')
      await btn(/我的产品/).click()
      assert.match(await l('.portfolio-product').first().innerText(), /已接入/)
      await fit('.portfolio-product', '在售 API 接入状态')
      await btn('开发者社区').click()
      await fit('.program-page', 'API 入选记录')
      assert.match(await l('.program-page').innerText(), /最近入选[\s\S]*API 接入/)
      await save(hub)
      await place(hub, {kind:'meetup',recommend:hf.opened[0].id})
      const eventPanel = '.panel:has([aria-label="开发者日推荐模型"])'
      await fit(eventPanel, '开发者日推荐')
      assert.match(await l(eventPanel).innerText(), /花费 3M[\s\S]*抵扣 6M[\s\S]*推荐同行模型入选.*下次省 6M/)
      hf.pivot = 1
      hf.endpointOffers = [hf.models[0].id]
      await save(hub)
      await place(hub, {kind:'program',service:'support',sector,endpoint:true})
      await fit('.program-page', '高级托管')
      assert.match(await l('.program-page').innerText(), /剩 1 轮\s+收入 ¥7\.38\/次\s+预留 2 点算力/)
      await p.setViewportSize({width:1280,height:692})
    }

    // 先短租再发布的试算必须保留草稿，剩余行动不够两步时仍可直接补租。
    const compute = companyGame(19)
    compute.companies[0].cash = 300
    const selectFlagship = async (orders) => {
      await save(compute, orders)
      await nav('model')
      if (!await l('.sizes').isVisible()) await btn('专家微调').click()
      await l('.sizes button').last().click()
      await quote.press('End')
      assert.match(await l('.estimate').innerText(), /含补租/)
    }
    await save(compute)
    await nav('resources')
    await btn('洽谈共享集群').click()
    assert.equal(await p.getByLabel('合作方式').inputValue(), 'cloud')
    assert.deepEqual((await get()).orders, [])
    await selectFlagship([])
    const lease = l('.lease-choice')
    const total = Number((await lease.innerText()).match(/短租加发布共 (\d+)M/)[1])
    const title = await p.getByLabel('模型名称').inputValue()
    await lease.locator('button').click()
    assert.deepEqual((await get()).orders, [{kind:'lease'}])
    assert.equal(await lease.count(), 0)
    assert.equal(await quote.inputValue(), '28')
    assert.equal(await p.getByLabel('模型名称').inputValue(), title)
    await l('button.launch').click()
    const leased = (await get()).orders
    assert.deepEqual(leased.map(a=>a.kind), ['lease','launch'])
    assert.equal(leased[1].design.size, 3)
    assert.equal(preview(compute, 0, leased).me.cash, 300 - total)
    await selectFlagship([{kind:'study'}, {kind:'consult'}])
    assert.equal(await lease.count(), 0)
    await l('button.launch').click()
    assert.deepEqual((await get()).orders.map(a=>a.kind), ['study','consult','launch'])
    // 集群页与交易页共用自有额度。长期租约可训练但不能转售，短租和补租都会阻止挂牌。
    const rented = companyGame(0)
    const tenant = rented.companies[0]
    tenant.leased.push({ units: 31, end: 3 })
    const workloads = [[3, 3], [0, 0]].map(([sector, size]) =>
      ({ kind: 'launch', design: template(rented, tenant, sector, size, 0, 'api') }))
    await save(rented, workloads)
    await nav('resources')
    const available = l('.compute-available')
    assert.match(await available.innerText(), /可训练 13 \/ 38 点[\s\S]*可出租 0 点/)
    assert.doesNotMatch(await l('.resource-summary').innerText(), /−0|其他加成 0|集群维护 0M/)
    await available.locator('button').click()
    assert.match(await available.innerText(), /可训练 13 点[\s\S]*可出租 0 点/)
    assert.equal(await l('.cloud-rates').count(), 0)
    await shot('cloud-limit')
    await save(rented, [{ kind: 'lease' }])
    await nav('resources')
    await btn('算力交易').click()
    assert.match(await l('.page').innerText(), /本轮已短租，不能同时挂牌/)
    await save(companyGame(0), [workloads[0]])
    await nav('resources')
    await btn('算力交易').click()
    assert.match(await l('.page').innerText(), /本轮已补租，不能同时挂牌/)
    await save(companyGame(0))
    await nav('resources')
    await btn('算力交易').click()
    await btn(/挂牌出租 7 点算力/).click()
    assert.match(await available.innerText(), /已挂牌 7 点/)
    await btn('撤回挂牌').click()
    assert.match(await available.innerText(), /可出租 7 点/)

    // 第六次变革后用同一款模型对照未达标和达标状态，三个桌面尺寸均须在首屏提交。
    let trials = product(0, 3, 'api')
    while (!trials.finish && trials.industry.waves.length < 6) trials = resolve(trials, [[], []])
    assert.equal(trials.industry.waves.length, 6)
    const openTrials = async () => {
      await save(trials)
      await nav('industry')
      await btn(/^AGI 试验/).click()
    }
    await openTrials()
    const autonomy = l('.test-card').nth(1)
    assert.match(await autonomy.innerText(), /还差 .* 分[\s\S]*迭代企业办公产品/)
    trials.companies[0].models[0].stat = [89, 96, 105, 108, 97]
    await openTrials()
    assert.doesNotMatch(await autonomy.innerText(), /迭代|达标/)
    const testButton = autonomy.locator('.act')
    assert.equal(await testButton.isEnabled(), true)
    for (const [width, height] of [[1280, 720], [1440, 900], [1920, 1080], [960, 540], [390, 844], [320, 640], [1280, 692]]) {
      await p.setViewportSize({ width, height })
      const buttons = await l('.test-card .act').evaluateAll((items) => {
        const dock = document.querySelector('.dock').getBoundingClientRect()
        return items.map((item) => item.getBoundingClientRect().bottom <= dock.top)
      })
      assert.equal(buttons.length, 3)
      assert.ok(width <= 660 ? buttons[0] : buttons.every(Boolean), '提交试验超出首屏 ' + width)
    }
    await shot('trial-ready')
    await testButton.click()
    assert.deepEqual((await get()).orders, [{ kind: 'trial', test: 1, sector: 3 }])
    assert.match(await autonomy.innerText(), /已加入计划/)
    assert.equal(await l('.test-card .act:enabled').count(), 0)
    await p.keyboard.press('Control+z')
    assert.equal(await testButton.isEnabled(), true)
    // 同轮先做试验，再完成相关课题。重载后仍按实际顺序列在普通成交之前。
    const lab = structuredClone(trials)
    lab.companies[0].techs.push('2.7', '0.7')
    Object.assign(lab.companies[0], { science: 150, cash: 600 })
    Object.assign(lab.env.tenders[0], { client: '明湖图书馆', sector: 3, threshold: 16, reward: 20 })
    const researchFirst = resolve(lab, [[{ kind: 'tender', id: 0, discount: 0 },
      { kind: 'trial', test: 1, sector: 3 }, { kind: 'paper', topic: 1, published: false }], []])
    await readReport(researchFirst)
    assert.match(await outcomes.innerText(), /首次通过 AGI 试验「长程自主」[\s\S]*首项前沿研究 · 自主完成「分层任务规划」[\s\S]*明湖图书馆/)
    assert.doesNotMatch(await l('#report-events').textContent(), /长程自主|分层任务规划/)
    await save(researchFirst, [{ kind: 'trial', test: 0, sector: 3 }, { kind: 'paper', topic: 0, published: true }])
    await l('.end-turn').click()
    await btn('确认结束').click()
    assert.match(await outcomes.innerText(), /技术胜利 · 前置成就达成/)
    assert.doesNotMatch(await outcomes.innerText(), /首次通过|首项前沿研究|可立项/)
    await btn(/^进入20/).click()
    await l('.end-turn').click()
    await btn('确认结束').click()
    assert.doesNotMatch(await l('.report-body').innerText(), /前置成就达成/)
    // 换代只按比保留旧款多赚的部分估算回本时间，行动用尽后仍显示原操作。
    const replacement = product(0, 3, 'api')
    await save(replacement)
    await nav('model')
    await l('.studio .sector-rail button').nth(3).click()
    await l('.sizes button').first().click()
    assert.match(await l('.launch').innerText(), /8M/)
    assert.match(await l('.payback').innerText(), /换代利润变化 \+4\.3M \/ 轮[\s\S]*约 2 轮/)
    assert.match(await l('.estimate').innerText(), /产品贡献/)
    assert.doesNotMatch(await l('.estimate').innerText(), /营业利润变化/)
    await shot('replacement')
    await quote.press('Home')
    assert.match(await l('.payback').innerText(), /换代利润变化 -3\.7M \/ 轮/)
    assert.doesNotMatch(await l('.payback').innerText(), /收回/)
    await nav('market')
    const actions = l('.product-actions .act')
    const labels = await actions.allInnerTexts()
    assert.equal(labels.length, 3)
    await save(replacement, [{ kind: 'study' }, { kind: 'consult' }, { kind: 'lease' }])
    await nav('market')
    assert.deepEqual(await actions.allInnerTexts(), labels)
    assert.equal(await l('.product-actions .act:disabled[title="行动点已用完"]').count(), 3)
    // 自有权重与三款同行权重。对手已建好生态一期，尚缺近期衍生或采用。
    let studio = companyGame(0, 1)
    for (let sector = 0; sector < 3; sector++) {
      studio = resolve(studio, studio.companies.map((c) =>
        c.id === 0 && sector ? [] : [{ kind: 'launch', design: template(studio, c, sector, 0, 0, 'open') }]
      ))
    }
    const [designer, author] = studio.companies
    studio.community = []
    designer.sales[0].units = 100
    author.eco = fastTarget(studio, 'eco')
    author.project.eco = 1
    author.meetups = 3
    await save(studio)
    await nav('model')
    await l('.studio .sector-rail button').nth(2).click()
    const catalog = p.getByRole('combobox', { name: '基于已有模型' })
    const cards = l('.base-option')
    assert.equal(await cards.count(), 3)
    assert.equal(await catalog.locator('option').count(), 5)
    assert.equal(await catalog.inputValue(), '')
    const suggested = await cards.last().getAttribute('data-base')
    const other = author.opened.find((m) => m.id !== suggested)
    await catalog.selectOption(other.id)
    assert.match(await l('.base-heading > small').innerText(), /生态验收/)
    await cards.nth(1).click()
    assert.equal(await catalog.inputValue(), designer.models[0].id)
    assert.doesNotMatch(await l('.base-heading > small').innerText(), /生态验收/)
    await btn('从零训练').click()
    assert.equal(await catalog.inputValue(), '')
    await cards.last().click()
    assert.equal(await catalog.inputValue(), other.id)
    assert.deepEqual((await get()).orders, [])
    const draft = { ...template(studio, designer, 2), base: other.id }
    const model = buildModel(studio, designer, draft)
    const projected = forecast(studio, { ...designer, models: [...designer.models, model] })
    const share = projected.sales.find((s) => s.sector === 2).share
    assert.equal(await cards.last().locator('small span').last().innerText(), '预计份额 ' + share + '%')
    await shot('base-picker')
    await l('button.launch').click()
    assert.deepEqual((await get()).orders, [{ kind: 'launch', design: draft }])
    await save(companyGame(1))
    await nav('research')
    await l('.tech-actions input[type=checkbox]').check()
    await l('.tech-actions .primary').click()
    assert.equal((await get()).orders.at(-1).publish,true)
    await save(companyGame(12))
    await nav('resources')
    await btn(/预订扩建/).click()
    assert.equal((await get()).orders.at(-1).kind,'reserveCluster')
    await save(product(21,3,'open',true))
    await nav('model')
    await l('.page-head .tabs button').nth(1).click()
    const weights = l('.version-page > .spread .fine')
    assert.match(await weights.innerText(), /基础训练成本 −24%.*算力 −3 点（最低 1 点）/)
    assert.doesNotMatch(await weights.innerText(), /同行从下一轮/)
    await shot('open-weights')
    await p.setViewportSize({width:390,height:844})
    await fit('.version-page', '开放权重说明')
    await shot('open-weights-mobile')
    await checkHelp('衍生训练与开放权重', /自研模型无需开放权重[\s\S]*同行从下一轮起[\s\S]*生态分和声誉/)
    await l('.version-page > .spread button.link').click()
    assert.match(await weights.innerText(), /发布后下轮起可用/)
    await checkHelp('模型谱系与复用', /自研模型无需开放权重.*下架后也能继续使用/)
    await l('.version-page > .spread button.link').click()
    await p.setViewportSize({width:1280,height:692})
    await btn(/托管上架/).click()
    assert.equal((await get()).orders.at(-1).source,'1-1')
    await nav('market')
    await l('.sector-rail button').nth(3).click()
    assert.match(await l('.price-settings').innerText(),/原作者分成 20%/)
    await save(product(22,3,'private'))
    await nav('market')
    await l('.sector-rail button').nth(3).click()
    await btn(/更新知识库/).click()
    assert.equal((await get()).orders.at(-1).kind,'refresh')
    await save(product(24,2,'api'))
    await nav('market')
    await l('.sector-rail button').nth(2).click()
    await l('.price-settings select').selectOption('studio')
    assert.equal((await get()).orders.at(-1).policy,'studio')
    assert.ok(await btn(/确认调价/).isDisabled())
    // 同时列出所有亏损产品，包含锁价产品。查看不更改回合计划。
    const runway = companyGame(24)
    runway.companies[0].cash = 500
    const cheap = (g, sector, size) => ({
      kind: 'launch', design: { ...template(g, g.companies[0], sector, size, 0, 'api'), price: 3 },
    })
    const profitable = cheap(runway, 1, 0)
    profitable.design.price = 10
    // 预计营业利润和产品结余均为正，零星亏损仍可在市场查看。
    const strongProduct = cheap(runway, 2, 0)
    strongProduct.design.price = 12
    const mild = [profitable, cheap(runway, 0, 1)]
    await save(runway, [...mild, strongProduct])
    await nav('market')
    await btn(/我的产品/).click()
    assert.match(await l('.portfolio-product').filter({ hasText: '工业视觉' }).innerText(), /贡献 -0\.2M/)
    await l('.end-turn').click()
    await l('.report-body').waitFor()
    // 少一款盈利产品时，固定收入仍能覆盖亏损，但扣除工资、设施维护费后产品结余已为负。
    await save(runway, mild)
    await l('.end-turn').click()
    assert.match(await l('.loss-reminder').innerText(), /工业视觉/)
    const lockedGame = resolve(runway, [[profitable, cheap(runway, 2, 3)], []])
    const priceLock = { kind: 'pricing', sector: 2, policy: 'studio' }
    await save(lockedGame, [priceLock])
    await l('.end-turn').click()
    await btn(/创意内容.*查看亏损产品/).click()
    assert.match(await l('.portfolio-product').first().innerText(), /创意内容[\s\S]*专业制作锁价中/)
    await save(lockedGame, [priceLock, cheap(lockedGame, 3, 1)])
    await l('.end-turn').click()
    assert.match(await l('.loss-reminder').innerText(), /2 款产品预计亏损，共 4\.5M/)
    await btn(/2 款产品预计亏损.*创意内容、企业办公.*查看亏损产品/).click()
    const portfolio = l('.portfolio-product')
    assert.match(await portfolio.first().innerText(), /创意内容[\s\S]*专业制作锁价中/)
    assert.match(await portfolio.nth(1).innerText(), /企业办公[\s\S]*贡献 -/)
    assert.match(await portfolio.last().innerText(), /搜索助手/)
    await portfolio.nth(1).getByText('查看行情').click()
    assert.equal(await l('.sector-rail .on b').innerText(), '企业办公')
    await btn(/我的产品/).click()
    assert.match(await portfolio.first().innerText(), /创意内容/)
    assert.match(await portfolio.nth(1).innerText(), /企业办公/)
    await btn(/我的产品/).click()
    assert.match(await portfolio.first().innerText(), /搜索助手/)
    assert.equal((await get()).orders.length, 2)
    await l('.end-turn').click()
    assert.equal(await l('.loss-reminder').count(), 0)
    assert.match(await l('dialog[open]').innerText(), /还剩 2 点行动/)
    // 只关掉确认框不算查看。查看后若单款亏损加重，应重新显示金额。
    await save(lockedGame, [{ kind: 'price', sector: 2, value: 6 }])
    await l('.end-turn').click()
    await btn('继续安排').click()
    await l('.end-turn').click()
    await btn(/预计亏损 1\.7M.*查看亏损产品/).click()
    await portfolio.first().getByText('查看行情').click()
    await firstQuote.press('Home')
    await firstQuote.press('ArrowRight')
    await btn('确认调价至 ¥4').click()
    await l('.end-turn').click()
    assert.match(await l('.loss-reminder').innerText(), /预计亏损 3\.5M/)
    // 总亏损减少但另一个领域开始亏损，也应重新提醒。
    const newLine = cheap(lockedGame, 3, 1)
    newLine.design.price = 10
    await save(lockedGame, [newLine])
    await l('.end-turn').click()
    await btn(/预计亏损 4\.3M.*查看亏损产品/).click()
    await portfolio.first().getByText('查看行情').click()
    await firstQuote.press('Home')
    for (let i = 0; i < 3; i++) await firstQuote.press('ArrowRight')
    await btn('确认调价至 ¥6').click()
    await l('.end-turn').click()
    assert.equal(await l('.loss-reminder').count(), 0)
    await btn('继续安排').click()
    await l('.sector-rail button').nth(3).click()
    await firstQuote.press('Home')
    await btn('确认调价至 ¥3').click()
    await l('.end-turn').click()
    assert.match(await l('.loss-reminder').innerText(), /2 款产品预计亏损，共 1\.9M/)
    // 仅剩已检查的亏损时直接结算。新一轮仍可提醒。
    const checkedLoss = structuredClone(lockedGame)
    checkedLoss.env.decision = -1
    checkedLoss.env.ballot = []
    await save(checkedLoss, [cheap(checkedLoss, 3, 1), { kind: 'consult' }, { kind: 'study' }])
    await l('.end-turn').click()
    await btn(/查看亏损产品/).click()
    await l('.end-turn').click()
    await btn(/^进入20/).click()
    await l('.end-turn').click()
    assert.ok(await l('.loss-reminder').isVisible())
    // 预演随许可切换，原许可继续服务，切换后停止。不能提前修改计划或原公司。
    const service = product(0,3,'api')
    service.companies[0].program = { service: 'free', sector: 3, start: 0 }
    await save(service)
    await nav('model')
    await l('.studio .sector-rail button').nth(3).click()
    const changeLabel = l('.studio-summary em.pill')
    await l('.licensing').getByText('私有部署').click()
    assert.match(await changeLabel.innerText(), /换代 · 停止公开体验/)
    assert.ok((await changeLabel.getAttribute('title')).includes(service.companies[0].models[0].name))
    await shot('service-change')
    await l('.licensing').getByText('商业 API').click()
    assert.doesNotMatch(await changeLabel.innerText(), /停止/)
    assert.deepEqual((await get()).orders, [])
    assert.equal((await get()).game.companies[0].program.service, 'free')
    const audited = product(4, 3, 'api')
    audited.companies[0].models[0].certified = true
    await save(audited)
    await nav('model')
    await l('.studio .sector-rail button').nth(3).click()
    const renewal = l('.studio-summary .renewal')
    const reviewCost = (await renewal.innerText()).match(/重新认证 (\d+M)/)[1]
    assert.equal(await renewal.locator('.ap-cost').getAttribute('aria-label'), '1 点行动')
    assert.deepEqual((await get()).orders, [])
    assert.ok((await get()).game.companies[0].models[0].certified)
    await shot('renewal-cost')
    await l('button.launch').click()
    const updated = await get()
    assert.equal(reviewCost, 4 + updated.orders[0].design.size + 'M')
    assert.ok((await btn(/申请可靠性认证/).innerText()).includes(reviewCost))
    assert.deepEqual(updated.orders.map(a => a.kind), ['launch'])
    const publicTrial = product(0,3,'api')
    publicTrial.companies[0].models[0].price = 12
    await save(publicTrial)
    await nav('market')
    await btn('专项计划').click()
    const details = await l('section:has(> [data-program="free-3"])').innerText()
    assert.match(details, /报价 ¥12\s+收入 ¥8\.4\/次\s+成本 ¥[\d.]+\/次/)
    assert.doesNotMatch(details, /例如/)
    await l('[data-program="free-3"] .act').click()
    assert.equal((await get()).orders.at(-1).service,'free')
    await l('[data-program="priority-3"] .act').click()
    assert.equal((await get()).orders.at(-1).service,'priority')
    const contract = product(26,3,'private')
    Object.assign(contract.env.tenders[0],{sector:3,threshold:1})
    const delivering = structuredClone(contract)
    delivering.companies[0].nextBid = delivering.turn + 1
    delivering.env.decision = -1
    await save(delivering, [{ kind: 'price', sector: 3, value: 14 }])
    assert.equal(await btn('查找采购合同').count(), 0)
    await nav('business')
    assert.match(await l('.tender-guide').innerText(), /正在交付上轮订单，本轮暂停投标/)
    assert.equal(await l('.contract .discount').count(), 0)
    const offers = skip(skip(contract))
    offers.env.decision = -1
    offers.env.ballot = []
    const [seller, rivalBidder] = offers.companies
    const otherModel = buildModel(offers, rivalBidder, template(offers, rivalBidder, 3), 0)
    otherModel.quality = seller.models[0].quality + 4
    otherModel.license = 'api'
    rivalBidder.models = [otherModel]
    Object.assign(offers.env.tenders[0], { sector: 3, threshold: 1, reward: 35, bonus: 'api', client: '甲方' })
    Object.assign(offers.env.tenders[1], { sector: 3, threshold: 1, reward: 20, bonus: 'private', client: '乙方' })
    await save(offers)
    const tips = l('.agenda .advisor button')
    assert.ok(await tips.count() <= 2)
    assert.match(await tips.first().innerText(), /乙方/)
    await tips.first().click()
    assert.equal(await l('.contract[aria-current]').getAttribute('aria-label'), '乙方')
    assert.doesNotMatch(await l('.agenda').innerText(), /可投标/)
    await l('.contract[aria-current] .act').click()
    assert.doesNotMatch(await l('.agenda').innerText(), /可投标/)
    offers.env.tenders[0].bonus = 'private'
    await save(offers)
    assert.match(await tips.first().innerText(), /甲方/)
    otherModel.quality += 30
    await save(offers)
    assert.doesNotMatch(await l('.agenda').innerText(), /可投标/)
    await nav('business')
    assert.equal(await l('.contract .act:enabled').count(), 2)
    assert.doesNotMatch(await l('.agenda').innerText(), /可投标/)
    await save(contract)
    await nav('business')
    assert.equal(await l('.tender-outlook').first().innerText(), '暂无已知对手')
    assert.equal(await l('.tender-outlook .mint').count(), 0)
    assert.match(await l('.tender-guide').innerText(), /委托交付除外/)
    await l('.contract').first().locator('input[type="checkbox"]').check()
    await l('.contract').first().locator('.act').click()
    assert.equal((await get()).orders.at(-1).outsource,true)
    // 固定公开的对手评分，检查分界及让价后的即时变化。
    const tender = contract.env.tenders[0]
    const [bidder, competitor] = contract.companies
    competitor.models = [buildModel(contract, competitor, template(contract, competitor, 3), 0)]
    const scoreBid = c => tenderScore(contract, c, tender, 0).value
    for (const [difference, expected, tone] of [[6, '领先 6 分', 'mint'], [5.9, '领先 5.9 分', 'amber'],
      [0, '持平', 'amber'], [-3, '落后 3 分', 'amber'], [-3.1, '落后 3.1 分', 'danger']]) {
      competitor.models[0].quality += scoreBid(bidder) - scoreBid(competitor) - difference
      await save(contract)
      await nav('business')
      assert.equal(await l('.tender-outlook b').first().innerText(), expected)
      assert.ok(await l('.tender-outlook').first().locator('b.' + tone).isVisible())
    }
    await shot('tender-gap')
    await l('.contract').first().locator('.discount button').last().click()
    assert.equal(await l('.tender-outlook b').first().innerText(), '领先 9.5 分')
    const g = middle()
    const intel = structuredClone(g)
    const rival = intel.companies[1]
    rival.cluster = 0
    Object.assign(rival.models[0], { dual: true, quality: 60 })
    await save(intel)
    await nav('victory')
    await btn('公司情报').click()
    await l('button.minor').filter({ hasText: rival.name }).first().click()
    await p.getByText('集群 1 级', { exact: true }).waitFor()
    assert.match(await l('.intel-entry').first().innerText(), /评测 57 ·/)

    await save(g)
    await l('.campus').waitFor()
    const mapFilter = () => l('.map-image').evaluate((el) => getComputedStyle(el).filter)
    assert.equal(await mapFilter(), 'saturate(0.46) brightness(0.68) contrast(0.92)')
    assert.equal(await l('.landmark').count(), 6)
    assert.equal(await l('.urgent-bubble:visible').count(), 4)
    await btn('隐藏园区标记').click()
    assert.equal(await mapFilter(), 'none')
    assert.equal(await l('.landmark:visible,.urgent-bubble:visible').count(), 0)
    await btn('显示园区标记').click()
    assert.equal(await l('.dock nav kbd').count(), 8)
    await p.keyboard.press('2')
    await l('.research-page').waitFor()
    await p.keyboard.press('Escape')
    await l('.campus').waitFor()
    const box = l('.inbox-panel')
    await l('.inbox-bell').click()
    await box.waitFor()
    assert.match(await box.innerText(), /一期完成/)
    assert.match(await box.innerText(), /优先购买/)
    await shot('inbox')
    await box.getByRole('button', { name: /同价续约/ }).click()
    await box.locator('.inbox-choices').first().locator('.act:enabled').first().click()
    await box.locator('.inbox-choices .act').first().click()
    await box.getByRole('button', { name: /接受邀请/ }).click()
    await box.getByRole('button', { name: /同意提议/ }).click()
    await box.getByRole('button', { name: /购入一批/ }).click()
    assert.deepEqual(
      (await get()).orders.map((o) => o.kind),
      ['choice', 'retain', 'vote', 'accept', 'statement', 'buyCard']
    )
    assert.equal(preview(g, 0, (await get()).orders).ap, 2)
    await btn('返回计划').click()

    // 同一家公司可以既收到友好提议又收到合作邀请。换人时不沿用别人的签约条件。
    await save(g)
    await nav('business')
    await btn(/合作与外交/).click()
    const contact = p.getByLabel('交涉对象')
    await l('[data-delegate="3"]').click()
    assert.equal(await contact.inputValue(), '3')
    await p.getByLabel('附带签约金').selectOption('12')
    await contact.selectOption('1')
    assert.equal(await p.getByLabel('附带签约金').inputValue(), '0')
    await contact.selectOption('3')
    await btn('提议建立友好关系').click()
    await btn('发起合作').click()
    assert.deepEqual((await get()).orders, [
      {kind:'statement',to:3,move:'friend'}, {kind:'propose',to:3,deal:'research'},
    ])
    await contact.selectOption('2')
    assert.match(await l('.partnership').innerText(), /另发邀请将替换/)
    await contact.selectOption('3')
    assert.match(await l('.partnership').innerText(), /已邀请联合研究/)
    // 一轮同类选择只计一项，主动谴责不产生待办，选择与撤销同步各处标记。
    const grouped = structuredClone(g)
    grouped.relations.push({ a: 0, b: 3, status: 'neutral', until: 0,
      pending: { kind: 'friend', from: 3, turn: g.turn - 1 },
      grievance: { by: 3, turn: g.turn - 1, reason: '搜索助手领域降价抢客' } })
    grouped.offers.push({ from: 2, to: 0, deal: 'research', bonus: 0, end: g.turn + 1 })
    grouped.companies[3].stock = { ...grouped.companies[1].stock }
    await save(grouped)
    await btn('本轮待办 6 项').click()
    assert.match(await box.innerText(), /本轮外交 · 可选 1 项/)
    assert.equal((await box.innerText()).match(/研究对方已掌握的技术/g).length, 1)
    assert.match(await box.innerText(), /经营提醒/)
    assert.doesNotMatch((await box.locator('h4').allTextContents()).join(' '), /降价抢客/)
    assert.equal(await box.getByRole('button', { name: /查看外交影响/ }).count(), 0)
    for (const name of [/接受邀请/, /同意提议/, /购入一批/])
      assert.equal(await box.getByRole('button', { name }).count(), 2)
    await box.getByRole('button', { name: /同意提议/ }).last().click()
    assert.equal((await get()).orders.at(-1).to, 3)
    await btn('返回计划').click()
    await btn('本轮待办 5 项').waitFor()
    await nav('business')
    await btn(/合作与外交/).click()
    const pendingPeers = () => l('.company-node:has(.invite-dot)').evaluateAll(nodes => nodes.map(n => n.dataset.delegate))
    const businessBadge = l('.page-head .tabs button').filter({hasText:'合作与外交'}).locator('span')
    assert.deepEqual(await pendingPeers(), ['1','2'])
    assert.equal(await businessBadge.innerText(), '1')
    assert.match(await l('.contact').innerText(), /已加入计划/)
    await p.keyboard.press('Control+z')
    await btn('本轮待办 6 项').waitFor()
    assert.deepEqual(await pendingPeers(), ['1','2','3'])
    assert.equal(await businessBadge.innerText(), '2')
    assert.match(await l('.contact').innerText(), /合作邀请 2 份.*外交提议 2 份.*每类本轮可答复 1 份/)
    assert.match(await l('.boundary').innerText(), /搜索助手领域降价抢客/)
    await btn('公开谴责').click()
    assert.equal((await get()).orders.at(-1).move, 'denounce')
    await nav('resources')
    const cardTab = l('.page-head .tabs button').last()
    assert.equal(await cardTab.locator('span').innerText(), '1')
    await cardTab.click()
    const shopTab = l('.gpu-heading .tabs button').first()
    assert.equal(await shopTab.locator('span').innerText(), '1')
    await l('.inbox-bell').click()
    await box.getByRole('button', { name: /购入一批/ }).first().click()
    await btn('返回计划').click()
    assert.equal(await cardTab.locator('span').count(), 0)
    assert.equal(await shopTab.locator('span').count(), 0)
    await save(g)
    await nav('market')
    await l('.sector-rail button').nth(g.companies[0].models[0].sector).click()
    const select = l('.price-settings select')
    await select.selectOption('median')
    assert.equal((await get()).orders.at(-1).policy, 'median')
    await select.selectOption('manual')
    assert.equal((await get()).orders.length, 0)
    await select.selectOption('premium')
    await btn(/启用蒸馏双档/).click()
    assert.equal((await get()).orders.at(-1).dual, true)
    await shot('price')
    await btn(/撤销服务调整/).click()
    await l('input[aria-label="调整报价"]').press('End')
    await btn(/确认调价/).click()
    assert.equal((await get()).orders.at(-1).value, 28)
    assert.match(await l('.price-settings').innerText(), /下轮恢复/)
    await nav('resources')
    assert.equal(await l('[data-center]').count(), 4)
    await l('[data-center="hub"] .act').click()
    assert.equal((await get()).orders.at(-1).option, 'hub')
    await shot('centers')
    await save(g)
    await nav('resources')
    await l('[data-center="lab"] .act').click()
    assert.equal((await get()).orders.at(-1).option, 'lab')
    await l('.page-head .tabs button').nth(1).click()
    await l('[data-recruit="2"] .numeric button').last().click()
    await l('[data-recruit="2"] .act').click()
    assert.equal((await get()).orders.at(-1).amount, reserveBid(2) + 1)
    await nav('model')
    await l('.sector-rail button').nth(0).click()
    await l('.sizes button').last().click()
    const add = l('.mix-grid>div').first().locator('button').last()
    for (let n = 0; n < 3; n++) await add.click()
    assert.ok(await add.isDisabled())
    assert.match(await l('.launch-risk > b').innerText(), /^事故率 \d+%$/)
    await checkHelp('可靠性与发布事故', /今年的认证线为/)
    assert.match(await l('.feedback-hint').innerText(), /研发中心/)
    await shot('studio')
    await l('button.launch').click()
    const placed = await get()
    assert.equal(
      placed.orders.at(-1).design.data.reduce((a, b) => a + b),
      11
    )
    const plan = preview(g, 0, placed.orders)
    assert.equal(feedback(g, plan.me).available, 0)
    assert.ok(!plan.error)
    await p.reload()
    await btn('继续经营').click()
    await l('.save-slot').first().click()
    await l('.campus').waitFor()
    assert.deepEqual((await get()).orders, placed.orders)
    await save(g)
    await nav('victory')
    await shot('paths')
    const civic = l('.path-card').nth(3)
    assert.match(await civic.innerText(), /声誉至少 45/)
    assert.ok(
      (await civic.locator('.act').innerText()).includes(projectFee(g, g.companies[0], 'civic') + 'M')
    )
    await civic.locator('.goal-foot button').click()
    assert.match(await l('dialog').innerText(), /常规 72M \/ 提前 90M/)
    await p.keyboard.press('Escape')
    await civic.locator('.act').click()
    assert.equal((await get()).orders.at(-1).path, 'civic')
    await civic.locator('.goal-foot button').click()
    await btn('治理胜利验收').click()
    assert.match(await l('.hint-panel:popover-open').innerText(), /80%/)
    await p.keyboard.press('Escape')
    assert.match(await l('dialog').innerText(), /本轮已安排一期/)
    await p.keyboard.press('Escape')
    await civic.getByRole('button', { name: '撤回一期建设' }).click()
    assert.equal((await get()).orders.length, 0)
    await civic.locator('.act').click()
    for (const [width, height] of [
      [1536, 864],
      [1280, 692],
      [920, 626],
      [812, 375],
      [390, 844],
      [375, 812],
      [320, 568],
    ]) {
      await p.setViewportSize({ width, height })
      await fit('.hud', '顶栏 ' + width)
      await l('.inbox-bell').click()
      await fit('dialog .modal-content', '待办 ' + width)
      if (width === 390 || width === 320) await shot('inbox-' + width)
      await p.keyboard.press('Escape')
      for (const [name, selector] of [
        ['victory', '.path-cards'],
        ['resources', '.centers'],
        ['market', '.market-page'],
        ['model', '.model-page'],
      ]) {
        await nav(name)
        await fit(selector, name + ' ' + width)
        if (name === 'victory' && width >= 1280) {
          const bottom = await l('.path-card .review-status').evaluateAll((els) =>
            Math.max(...els.map((el) => el.getBoundingClientRect().bottom))
          )
          const bar = await l('[data-page="victory"]').first().boundingBox()
          assert.ok(bottom <= bar.y + 1, '4 条路线的验收条件应同时可见')
        }
        if (width === 390 || width === 1280) await shot(name + '-' + width)
      }
    }
    await p.setViewportSize({ width: 1280, height: 692 })
    const hearing = structuredClone(g)
    hearing.companies[0].project.civic = 1
    hearing.relations.push({
      a: 0,
      b: 1,
      status: 'neutral',
      until: 0,
      grievance: { by: 0, turn: g.turn - 1, reason: '搜索助手领域降价抢客', covered: true },
    })
    await save(hearing)
    await nav('victory')
    const listen = civic.locator('.project-hearing')
    assert.equal(await listen.locator('.ap-cost').innerText(), '2')
    assert.equal(await civic.locator('.project-plain .ap-cost').innerText(), '1')
    await shot('hearing')
    await l('.inbox-bell').click()
    assert.match(await box.innerText(), /搜索助手领域降价抢客 · 可听证/)
    await box.getByRole('button', { name: '查看验收', exact: true }).click()
    await listen.click()
    assert.deepEqual((await get()).orders.at(-1), { kind: 'project', path: 'civic', hearing: true })
    assert.match(await civic.innerText(), /已安排听证/)
    await civic.getByRole('button', { name: '撤回验收申请' }).click()
    assert.equal((await get()).orders.length, 0)
    await civic.locator('.project-plain').click()
    assert.equal((await get()).orders.at(-1).hearing, undefined)
    const appealed = structuredClone(hearing)
    appealed.companies[0].lastAppealable = appealed.companies[0].lastPenalty = g.turn - 1
    await save(appealed)
    await l('.inbox-bell').click()
    await box.getByRole('button', { name: '前往胜局' }).click()
    assert.ok(await civic.locator('.project-plain').isDisabled())
    assert.ok(await listen.isEnabled())
    await listen.click()
    assert.equal((await get()).orders.at(-1).hearing, true)
    const priceWar = structuredClone(g)
    const teammate = priceWar.companies[1]
    const sector = priceWar.companies[0].models[0].sector
    Object.assign(teammate.models[0], { sector, price: 12 })
    Object.assign(teammate.sales[0], { sector, share: 18 })
    priceWar.relations.push({ a: 0, b: 1, until: g.turn + 3, status: 'friend' })
    await save(priceWar)
    const safeQuote = Math.min(12, priceWar.companies[0].models[0].price - 1)
    await nav('model')
    await l('.sector-rail button').nth(sector).click()
    await quote.press('Home')
    assert.ok((await l('.price-line .quote-warning').innerText()).includes('≥ ¥' + safeQuote))
    await quote.press('End')
    assert.equal(await l('.price-line .quote-warning').count(), 0)
    await nav('market')
    await l('.sector-rail button').nth(sector).click()
    await l('input[aria-label="调整报价"]').press('Home')
    assert.ok((await l('.price-editor .quote-warning').innerText()).includes('报价不低于 ¥' + safeQuote))
    await btn('友好降价争议').click()
    assert.match(await l('.hint-panel:popover-open').innerText(), /每违约一次/)
    await p.keyboard.press('Escape')
    await l('.quote-tag').first().waitFor()
    assert.ok(await l('.quote-danger').isVisible())
    assert.ok(await l('.quote-base').isVisible())
    assert.equal(await l('.market-board .share-bar').count(), 1)
    const tags = await l('.quote-tag').evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().toJSON()))
    for (const [i, a] of tags.entries())
      for (const b of tags.slice(i + 1))
        assert.ok(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom)
    await btn(/确认调价/).click()
    await nav('victory')
    await l('.inbox-bell').click()
    assert.ok((await box.locator('.quote-warning').innerText()).includes('报价不低于 ¥' + safeQuote))
    await box.getByRole('button', { name: /检查报价/ }).click()
    await l('.price-editor').waitFor()
    assert.equal(await l('input[aria-label="调整报价"]').inputValue(), '3')
    await save(g, [{ kind: 'consult' }, { kind: 'project', path: 'market' }])
    assert.match(await l('.save-slot').first().innerText(), /第 2 步/)
    assert.equal((await get()).orders.length, 2)
    await l('.save-slot').first().click()
    await l('.campus').waitFor()
    assert.deepEqual((await get()).orders, [{ kind: 'consult' }])

    // 标准四人局第 36 轮。常规分已够，提前立项还差 28.1 分。
    let race = newMatch({ ...STANDARD, seed: 'victory-review' },
      [0, 3, 2, 4].map((faction, i) => ({ name: FACTIONS[faction].name, faction, bot: i !== 0 })))
    while (race.turn < 35) race = resolve(race, [[], [], [], []])
    const company = race.companies[0]
    Object.assign(company, { market: 288.9, cash: 1200, tenders: 3 })
    for (let sector = 0; sector < 4; sector++) {
      const model = buildModel(race, company, template(race, company, sector, 1, 0, 'api'))
      model.released = race.turn - 1
      company.count++
      company.models.push(model)
    }
    await save(race)
    await nav('victory')
    const market = l('.path-card').nth(1)
    assert.match(await market.innerText(), /商业胜利 · 提前立项/)
    assert.equal(await market.locator('h3').innerText(), '全球云平台')
    assert.match(await market.innerText(), /288.9\s*\/ 317 分/)
    assert.match(await market.innerText(), /还差 28.1 分/)
    assert.match(await market.innerText(), /2033 年起，常规立项需 278 分/)
    assert.match(await market.locator('.race').getAttribute('aria-label'), /提前立项 317 分/)
    assert.ok(await market.locator('.project-plain').isDisabled())
    const rule = await market.locator('.review-status p').innerText()
    await market.locator('.goal-foot button').click()
    assert.match(await l('dialog').innerText(), /288.9 \/ 317 分/)
    assert.match(await l('dialog').innerText(), /还差 28.1 分/)
    assert.ok((await l('dialog .review-status p').innerText()).startsWith(rule))
    assert.match(await l('dialog').innerText(), /模型经营已达标，无需售卡/)
    assert.ok(!(await l('dialog .goal-alternative button').first().isVisible()))
    assert.doesNotMatch(await l('dialog').innerText(), /用户数领跑轮次|调整报价|累计售卡满|赢得采购合同|在售模型/)
    await l('dialog .goal-alternative summary').click()
    assert.match(await l('dialog').innerText(), /用户数领跑轮次/)
    assert.match(await l('dialog').innerText(), /赢得采购合同/)
    await btn('追踪商业胜利').click()
    await nav('campus')
    const strip = l('.agenda .goal-strip')
    assert.match(await strip.innerText(), /288.9 \/ 317 分/)
    assert.match(await strip.innerText(), /还差 28.1 分/)
    await save({ ...race, turn: firstTurnOf(race, 2033) })
    assert.match(await strip.innerText(), /288.9 \/ 278 分/)
    await nav('victory')
    assert.match(await market.innerText(), /商业胜利 · 常规立项/)
    assert.doesNotMatch(await market.innerText(), /317 分/)
    assert.ok(await market.locator('.project-plain').isEnabled())

    // 只在本轮刚能开工时突出立项。越过分数线但资金不足、已达标多轮都不重复提示。
    const sprint = structuredClone(race)
    sprint.companies[0].market = sprint.companies[0].history.at(-1).market = 316.9
    await save(sprint)
    await l('.end-turn').click()
    await btn('确认结束').click()
    assert.match(await outcomes.innerText(), /商业 [\d.]+ \/ 317 分 · 可立项 · 全球云平台 113M/)
    assert.doesNotMatch(await l('#report-events').textContent(), /商业胜利 · 提前立项/)
    await shot('project-opening')
    await btn(/^进入20/).click()
    await l('.end-turn').click()
    await btn('确认结束').click()
    assert.doesNotMatch(await l('.report-body').innerText(), /可立项/)
    const unfunded = structuredClone(sprint)
    unfunded.companies[0].cash = 30
    await readReport(skip(unfunded))
    assert.doesNotMatch(await l('.report-body').innerText(), /可立项/)

    // 商业验收看用户排名或产品结余。两条都不满足时，风险入口取代一般亏损提示。
    const applying = structuredClone(race)
    const applicant = applying.companies[0]
    applicant.market = 320
    applicant.project.market = 1
    const reviewPlan = [{ kind: 'project', path: 'market' }]
    const inspectEnd = async () => {
      await save(applying, reviewPlan)
      await l('.end-turn').click()
      await btn('继续安排').waitFor()
    }
    await inspectEnd()
    assert.equal(await l('.review-risk').count(), 0)
    assert.ok(await l('.loss-reminder').isVisible())
    for (const rival of applying.companies.slice(1)) {
      rival.models = applicant.models.map(m => ({ ...m, id: rival.id + '-' + m.id, price: 9, quality: 80, stat: [80,80,80,80,80] }))
    }
    await inspectEnd()
    assert.match(await l('.review-risk').innerText(), /商业验收有风险[\s\S]*用户数第 4 名 · 产品结余 -/)
    assert.equal(await l('.loss-reminder').count(), 0)
    await shot('review-risk')
    await l('.review-risk').click()
    assert.equal(await market.getAttribute('aria-current'), 'true')
    assert.deepEqual((await get()).orders, reviewPlan)
    applicant.cash = 75
    await inspectEnd()
    assert.match(await l('.review-risk').innerText(), /预计期末资金为负/)
    assert.equal(await btn(/查看融资/).count(), 1)
    applicant.cash = 1200
    for (const m of applicant.models) Object.assign(m, { quality: 114, price: 25, stat: [114,114,114,114,114] })
    await inspectEnd()
    assert.equal(await l('.review-risk, .loss-reminder').count(), 0)
    const approved = resolve(applying, [reviewPlan, [], [], []])
    assert.equal(approved.finish.victory, 'market')
    assert.ok(approved.companies[0].sales.some(s => s.revenue < s.service))

    // 两方都能申请二期时才比较达成率。不同路线使用各自的常规门槛。
    const duel = structuredClone(race)
    const [mine, challenger] = duel.companies
    mine.project.market = 1
    mine.market = 292.7
    Object.assign(duel.env.tenders[0], { sector: 1, threshold: 30 })
    Object.assign(challenger, {
      faction: 11, name: '智谱 AI', cash: 800, tech: 492.4,
      techs: [duel.available.find(t => t.startsWith('1.7'))],
      proofs: [0, 1].map(test => ({ test, model: 'prior', turn: duel.turn - 1, value: 111 })),
      models: [{ ...mine.models[0], quality: 120 }],
    })
    challenger.project.tech = 1
    // 双方同轮开建，简报面向下轮，回到胜局才是本轮。不能把已超额的前置当成剩余任务。
    const both = structuredClone(duel)
    const [cloudBuilder, rivalLab] = both.companies
    Object.assign(cloudBuilder, { market: 317.5, tenders: 21 })
    cloudBuilder.project.market = rivalLab.project.tech = 0
    rivalLab.tech = 545
    const projects = [[{ kind: 'project', path: 'market' }], [{ kind: 'project', path: 'tech' }], [], []]
    const afterFirst = resolve(both, projects)
    await readReport(afterFirst)
    assert.match(await outcomes.innerText(), /全球云平台.*一期完成.*二期验收/)
    assert.doesNotMatch(await outcomes.innerText(), /累计售卡|10 批/)
    assert.match(await l('.report-body').innerText(), /下轮验收竞争/)
    assert.doesNotMatch(await l('#report-events').textContent(), /智谱 AI 开建/)
    await shot('report-race')
    await p.keyboard.press('Escape')
    await nav('victory')
    assert.match(await l('.path-overview').innerText(), /本轮验收竞争/)
    await market.locator('.goal-foot button').click()
    const overview = l('dialog .goal-details')
    assert.match(await overview.innerText(), /可用资金[\s\S]*本轮验收竞争[\s\S]*二期验收 · 75M[\s\S]*上轮达标[\s\S]*产品结余/)
    assert.doesNotMatch(await overview.innerText(), /21 \/ 3|80%|领跑轮次/)
    await btn('商业胜利验收').click()
    assert.match(await l('.hint-panel:popover-open').innerText(), /80%/)
    await p.keyboard.press('Escape')
    await p.setViewportSize({ width: 390, height: 844 })
    await shot('goal-race')
    await btn('前往验收').click()
    assert.ok(await market.evaluate(el => document.activeElement === el))
    assert.ok(await market.locator('.project-plain').evaluate(el =>
      el.getBoundingClientRect().bottom <= document.querySelector('.dock').getBoundingClientRect().top))
    await p.setViewportSize({ width: 1280, height: 692 })
    const contested = resolve(afterFirst, projects)
    await save(contested)
    await btn('末轮简报').click()
    assert.match(await l('.final-outcome').innerText(), /同轮完工.*%.*%/)
    assert.doesNotMatch(await l('.report-body').innerText(), /下轮验收竞争/)
    const deficit = structuredClone(afterFirst)
    deficit.companies[0].cash = 75
    const retry = resolve(deficit, [projects[0], [], [], []])
    await readReport(retry)
    assert.match(await outcomes.innerText(), /验收未通过.*退回 60M.*保留一期/)
    const stockGame = structuredClone(both)
    stockGame.companies[0].stock = { generation: 1, use: 'training', quantity: 2, to: 1, cost: 12, price: 20, turn: both.turn - 1 }
    const city = { kind: 'city', index: 0, tier: 0 }
    await readReport(resolve(stockGame, [[city], [{ kind: 'buyCard', vendor: 0, slot: 0 }], [], []]))
    assert.match(await outcomes.innerText(), /获批，预算/)
    assert.match(await outcomes.innerText(), /售出 1 批.*回款 \+20M，毛利 \+8M.*剩余 1 批/)
    assert.doesNotMatch(await outcomes.innerText(), /未售出/)
    await readReport(skip(stockGame))
    assert.match(await outcomes.innerText(), /本轮未售出.*剩余 2 批/)
    // 多方分批购卡只列一条，同一笔回收、自用不能计作销售。云算力三种结果均直接显示。
    const lots = skip(newMatch({ ...STANDARD, seed: 'company-controls', seats: 4 },
      [3, 13, 1, 4].map((faction, id) => ({ faction, name: FACTIONS[faction].name, bot: !!id }))))
    lots.companies[0].stock = { generation: 0, use: 'training', quantity: 3, to: -1, cost: 12, price: 28, turn: 0 }
    const purchase = { kind: 'buyCard', vendor: 0, slot: 0 }
    const split = resolve(lots, [[], [purchase], [purchase], []])
    await readReport(split)
    assert.equal(await outcomes.locator('.brief-line').filter({hasText: '售出'}).count(), 1)
    assert.match(await outcomes.innerText(), /售出 2 批.*微软 1 批、谷歌 DeepMind 1 批.*回款 \+56M，毛利 \+32M，商业 \+9。剩余 1 批/)
    assert.deepEqual((await get()).game.reports[0].lines, split.reports[0].lines)
    await shot('report-cards')
    // 成交后没有余货时，仅本次结算能读到原成本。重载简报不能套用当天新卡价格。
    const lastLot = skip(companyGame(3))
    const use = buyersMarket(lastLot).use
    const card = cardTerms(lastLot, lastLot.companies[0], use)
    const cash = budgetFor(buyersMarket(lastLot), card)
    lastLot.companies[0].stock = { generation: card.generation, use, cost: card.cost, price: cash, quantity: 1, to: -1, turn: 0 }
    lastLot.companies[0].team = [{ talent: 0, end: lastLot.turn + 1 }]
    await save(lastLot)
    await l('.end-turn').click()
    await btn('确认结束').click()
    assert.ok((await outcomes.innerText()).includes('回款 +' + cash + 'M，毛利 +' + (cash - card.cost) + 'M'))
    assert.match(await outcomes.innerText(), /合约期满，已离职/)
    assert.doesNotMatch(await l('#report-events').textContent(), /合约期满，已离职/)
    await shot('report-sold')
    const soldOut = (await get()).game
    assert.equal(soldOut.companies[0].stock, undefined)
    await readReport(soldOut)
    assert.match(await outcomes.innerText(), /回款/)
    assert.doesNotMatch(await outcomes.innerText(), /毛利/)
    const hostGame = companyGame(0)
    const rentOut = (game, rate) => resolve(game, [[{ kind: 'host', units: 7, rate }], []])
    await readReport(rentOut(hostGame, 60))
    assert.match(await outcomes.innerText(), /租出 7\/7 点算力.*净收入 \+9\.1M/)
    await readReport(rentOut(skip(hostGame), 60))
    assert.match(await outcomes.innerText(), /租出 3\/7 点算力.*净收入 \+4\.5M，商业 \+0\.6/)
    assert.doesNotMatch(await l('#report-events').innerText(), /本轮挂牌/)
    await shot('report-cloud')
    await readReport(rentOut(skip(hostGame), 90))
    assert.match(await outcomes.innerText(), /本轮算力未租出，额度已失效/)
    const oldListing = rentOut(skip(hostGame), 90)
    oldListing.reports[0].lines.find(line => line.text.startsWith('本轮算力未租出')).text =
      '本轮挂牌的算力未售出。报价低的卖家优先成交，未售出的额度本轮到期。'
    await readReport(oldListing)
    assert.match(await outcomes.innerText(), /挂牌算力未成交/)
    await save(duel)
    const comparison = /OpenAI 商业 105\.3% · 智谱 AI 技术 105\.9%/
    const summary = l('.path-overview')
    const advisor = l('.agenda .advisor')
    assert.match(await advisor.innerText(), comparison)
    assert.match(await advisor.innerText(), /采购中标、推广、出租算力/)
    await l('.inbox-bell').click()
    assert.match(await box.innerText(), comparison)
    await p.keyboard.press('Escape')
    await nav('victory')
    assert.match(await summary.innerText(), /落后 0.6 个百分点/)
    assert.doesNotMatch(await l('.path-cards').innerText(), /超过 3 分的领先/)
    await market.locator('.project-plain').click()
    assert.match(await summary.innerText(), comparison)
    await market.getByRole('button', { name: '撤回验收申请' }).click()
    assert.deepEqual((await get()).orders, [])
    await save(duel, [{ kind: 'project', path: 'market' }, { kind: 'promote', sector: 0 }, { kind: 'host', units: 1, rate: 60 }])
    assert.match(await advisor.innerText(), /已申请验收 · 落后 0.6 个百分点/)
    assert.doesNotMatch(await advisor.innerText(), /采购中标|推广|出租算力/)
    challenger.tech = 489.6
    await save(duel)
    assert.match(await advisor.innerText(), /达成率持平，再比综合分/)
    const disputed = structuredClone(duel)
    const [appealing, , contender] = disputed.companies
    Object.assign(appealing, { civic: 325, votes: 3, sectorsAudited: [0, 1, 2], lastPenalty: duel.turn - 1, lastAppealable: duel.turn - 1 })
    Object.assign(appealing.project, { market: 0, civic: 1 })
    Object.assign(contender, { civic: 319.7, votes: 3, sectorsAudited: [0, 1, 2], cash: 600 })
    contender.project.civic = 1
    await save(disputed)
    assert.match(await advisor.innerText(), /可申请听证和验收 · 领先 1\.9 个百分点/)
    assert.match(await advisor.innerText(), /Meta 治理 115%/)
    await l('.inbox-bell').click()
    assert.match(await box.innerText(), /2 项对手工程一期完成/)
    assert.equal(await box.getByRole('button', { name: '查看对手' }).count(), 2)
    await p.keyboard.press('Escape')
    const hearingRival = structuredClone(disputed)
    const rivalCivic = hearingRival.companies[2]
    Object.assign(rivalCivic, { lastPenalty: duel.turn - 1, lastAppealable: duel.turn - 1 })
    await save(hearingRival)
    await l('.inbox-bell').click()
    await box.getByRole('button', { name: /查看对手 · Meta/ }).click()
    assert.match(await l('.intel-project').innerText(), /需听证后验收[\s\S]*不听证还需等 1 轮/)
    challenger.freezeUntil = duel.turn + 1
    await save(duel)
    assert.doesNotMatch(await advisor.innerText(), /达成率持平/)
    assert.match(await advisor.innerText(), /暂停建设/)
    delete challenger.freezeUntil
    mine.project.market = 0
    mine.market = 317
    await save(duel, [{ kind: 'project', path: 'market' }])
    assert.match(await advisor.innerText(), /距上限不超过 3 分/)
    assert.match(await advisor.innerText(), /我方已安排一期，最快下轮验收/)
    await nav('victory')
    assert.doesNotMatch(await summary.innerText(), /本轮验收竞争/)
    mine.tenders = 2
    await save(duel)
    await nav('victory')
    await market.locator('.goal-foot button').click()
    const modelGuide = l('dialog .goal-details')
    assert.match(await modelGuide.innerText(), /赢得采购合同\s*2 \/ 3/)
    assert.doesNotMatch(await modelGuide.innerText(), /显卡供应商/)
    await modelGuide.locator('.goal-alternative summary').click()
    assert.match(await modelGuide.innerText(), /显卡供应商/)

    // 先后两轮真实建造。无须猜测对手的计划，上一轮的排名达标也不意味着已经获胜。
    let late = newMatch({ ...STANDARD, seed: 'JXEDCZAQ' },
      [0, 9, 2, 4].map((faction, i) => ({ faction, name: FACTIONS[faction].name, bot: !!i })))
    while (late.turn < 37) late = skip(late)
    for (const c of late.companies.slice(0, 2)) {
      Object.assign(c, { cash: 940, tenders: 3, market: c.id ? 322.4 : 290.8 })
      for (let sector = 0; sector < 4; sector++) {
        const m = buildModel(late, c, template(late, c, sector, 1, 0, 'api'))
        m.released = late.turn - 1
        m.price = c.id ? 10 : 22
        c.count++
        c.models.push(m)
      }
    }
    const building = [[], [{ kind: 'project', path: 'market' }], [], []]
    const ahead = resolve(late, building)
    await readReport(ahead)
    assert.match(await l('.report-body').innerText(), /腾讯 · 下轮可能获得商业胜利[\s\S]*本轮用户数第 1 名，排名达标/)
    assert.doesNotMatch(await l('#report-events').textContent(), /腾讯 开建/)
    await shot('rival-report')
    await p.keyboard.press('Escape')
    assert.match(await advisor.innerText(), /本轮可能获得商业胜利[\s\S]*我方尚未开工，至少还需 2 轮/)
    assert.doesNotMatch(await advisor.innerText(), /可投标|争取对方的主要客户/)
    await advisor.getByRole('button', { name: /腾讯/ }).click()
    const intelProject = l('.intel-project')
    assert.match(await intelProject.innerText(), /全球云平台 · 一期完成[\s\S]*用户数第 1 名 · 产品结余 -[\d.]+M[\s\S]*用户数排前二或产品结余为正/)
    assert.equal(await advisor.count(), 0)
    await shot('rival-intel')
    await nav('victory')
    assert.match(await summary.innerText(), /腾讯 · 本轮可能获得商业胜利/)
    assert.doesNotMatch(await market.innerText(), /腾讯 · 仅差一期/)
    assert.doesNotMatch(await l('.path-cards').innerText(), /当前达标|当前未达标|上轮达标|上轮未达标/)
    await shot('rival-timing')
    const behind = resolve(ahead, building)
    assert.equal(behind.finish.winner, 1)
    await save(behind)
    await btn('查看棋盘').click()
    await nav('victory')
    assert.match(await summary.innerText(), /腾讯.*全球云平台.*获胜/)
    assert.match(await market.innerText(), /还差 [\d.]+ 分[\s\S]*工程 0 \/ 2/)
    assert.doesNotMatch(await l('.path-cards').innerText(), /当前达标|当前未达标|预计|申请验收|二期验收/)
    await shot('rival-finished')

    const earlySteps = structuredClone(race)
    Object.assign(earlySteps.companies[0], { models: company.models.slice(0, 2), tenders: 1 })
    await save(earlySteps)
    await nav('victory')
    assert.match(await market.innerText(), /在售模型 2 \/ 4 · 中标 1 \/ 3 或用户领跑 0 \/ 4/)

    // 两条前置途径都达成。上轮结余为负，本轮预计转正，零库存也可凭模型经营通过。
    const hybrid = structuredClone(race)
    const mixedBusiness = hybrid.companies[0]
    Object.assign(mixedBusiness, { market: 320, sold: 12, tenders: 19 })
    mixedBusiness.models.push(buildModel(hybrid, mixedBusiness, template(hybrid, mixedBusiness, 4, 1, 0, 'api')))
    mixedBusiness.count++
    for (const m of mixedBusiness.models) Object.assign(m, {
      released: hybrid.turn - 1, price: 15, quality: 90, stat: [90,90,90,90,90],
    })
    for (const other of hybrid.companies.slice(1, 3))
      other.models = mixedBusiness.models.map(m => ({ ...m, id: other.id + '-' + m.id, price: 11, quality: 97, stat: [97,97,97,97,97] }))
    const hybridFirst = resolve(hybrid, [reviewPlan, [], [], []])
    await readReport(hybridFirst)
    assert.match(await outcomes.innerText(), /一期完成.*用户数排前二或产品结余为正/)
    assert.doesNotMatch(await outcomes.innerText(), /当轮售卡/)
    await p.keyboard.press('Escape')
    assert.match(await advisor.innerText(), /可验收全球云平台[\s\S]*用户数排前二或产品结余为正/)
    await nav('victory')
    assert.match(await market.innerText(), /预计\s*产品结余\s*\+[\d.]+M/)
    assert.doesNotMatch(await market.innerText(), /本轮售卡|未售卡/)
    await market.locator('.goal-foot button').click()
    assert.doesNotMatch(await l('.goal-details').innerText(), /本轮售出显卡|新货下轮/)
    await shot('commercial-models')
    await l('.goal-alternative summary').click()
    assert.match(await l('.goal-details').innerText(), /本轮售出显卡，营业利润 ≥ 0/)
    await p.keyboard.press('Escape')
    await market.locator('.project-plain').click()
    await l('.end-turn').click()
    assert.equal(await l('.review-risk').count(), 0)
    const hybridEnd = resolve(hybridFirst, [reviewPlan, [], [], []])
    assert.equal(hybridEnd.finish.victory, 'market')
    await save(hybridEnd)
    await btn('末轮简报').click()
    assert.match(await l('.final-outcome').innerText(), /产品结余达标 · 用户数第 3 名/)

    // 售卡和模型两条路径互相独立，不能把另一条路径显示为剩余待办。
    const supplier = structuredClone(race)
    const vendor = supplier.companies[0]
    Object.assign(vendor, { faction: 3, name: '英伟达', market: 317, sold: 9, models: vendor.models.slice(0, 2) })
    Object.assign(supplier.companies[1], { faction: 0, name: 'OpenAI' })
    await save(supplier)
    await nav('victory')
    assert.equal(await market.locator('h3').innerText(), '全球算力网络')
    assert.ok(await market.locator('.project-plain').isDisabled())
    await market.locator('.goal-foot button').click()
    assert.match(await l('dialog').innerText(), /显卡供应商\s*9 \/ 10 批/)
    assert.doesNotMatch(await l('dialog').innerText(), /进入新领域|暂无用户/)
    await btn('追踪商业胜利').click()
    await nav('campus')
    assert.match(await strip.innerText(), /商业胜利/)
    assert.equal(await strip.getAttribute('title'), '全球算力网络')
    assert.match(await strip.innerText(), /已售显卡 9 \/ 10 批/)
    vendor.sold = 10
    await save(supplier)
    await nav('victory')
    assert.ok(await market.locator('.project-plain').isEnabled())
    assert.match(await market.innerText(), /显卡供应商已达标/)
    await market.locator('.goal-foot button').click()
    const guide = l('dialog .goal-details')
    assert.match(await guide.innerText(), /全球算力网络[\s\S]*一期部署超算集群，二期将各地的集群联网/)
    assert.match(await guide.innerText(), /10 \/ 10 批/)
    assert.doesNotMatch(await guide.innerText(), /分数已达标|每向同行售出/)
    await checkHelp('商业胜利计分', /每向同行售出 1 批显卡.*每笔订单得 1.5 点/)
    assert.match(await guide.innerText(), /本轮售出显卡，营业利润 ≥ 0/)
    assert.match(await guide.innerText(), /不含售卡收入/)
    assert.doesNotMatch(await guide.innerText(), /必须|在售模型|进入新领域|上轮未达标/)
    assert.ok(await guide.locator('.review-status').evaluate(el =>
      el.getBoundingClientRect().bottom <= el.closest('.modal-content').getBoundingClientRect().bottom))
    await btn('商业胜利验收').click()
    assert.match(await l('.hint-panel:popover-open').innerText(), /上轮 · 未售卡/)
    await p.keyboard.press('Escape')
    await shot('supplier-goal')
    await guide.locator('summary').click()
    assert.match(await guide.innerText(), /在售模型/)
    await guide.locator('summary').click()
    await btn('显卡市场').click()
    assert.ok(await l('.supply-card').isVisible())
    assert.match(await l('.equipment').innerText(), /全球算力网络/)

    // 复用商业路线两次原有的工程操作。二期当轮成交，用真实的验收和存档数据呈现结局。
    const project = { kind: 'project', path: 'market' }
    await nav('victory')
    assert.equal(await l('.path-card').count(), 4)
    assert.match(await market.locator('.project-plain').innerText(), /部署集群/)
    await market.locator('.project-plain').click()
    assert.deepEqual((await get()).orders, [project])
    await nav('campus')
    assert.match(await l('.agenda .order b').first().innerText(), /开建 全球算力网络/)
    await p.keyboard.press('Control+z')
    assert.deepEqual((await get()).orders, [])
    const grid = structuredClone(supplier)
    Object.assign(grid.companies[0], { models: [], cardRevenue: 212 })
    const phaseOne = resolve(grid, [[project, { kind: 'supply', use: 'training', quantity: 1, price: 35, to: 1, develop: true }], [], [], []])
    await save(phaseOne)
    await nav('victory')
    assert.match(await market.locator('.project-plain').innerText(), /申请验收.*全网互联/)
    await market.locator('.project-plain').click()
    assert.deepEqual((await get()).orders, [project])
    const built = resolve(phaseOne, [[project], [{ kind: 'buyCard', vendor: 0, slot: 0 }], [], []])
    assert.equal(built.finish.victory, 'market')
    await save(built)
    const hero = l('.result-hero')
    await hero.locator('img').evaluate(el => el.decode())
    assert.match(await hero.locator('.eyebrow').innerText(), /显卡销售达标/)
    assert.match(await hero.innerText(), /全球算力网络建成[\s\S]*11 批显卡.*247M/)
    assert.doesNotMatch(await hero.innerText(), /全球云平台|0 个模型版本/)
    await shot('grid-result')
    await btn('被改写的历史').click()
    assert.match(await l('dialog .note').first().innerText(), /全球算力网络.*训练增强版/)
    await p.setViewportSize({ width: 390, height: 844 })
    await fit('.result-hero', '全球算力网络')
    assert.ok(await hero.locator('img').isVisible())
    await shot('grid-mobile')
    await btn('末轮简报').click()
    await fit('.final-outcome', '联网验收')
    assert.match(await l('.final-outcome p').first().innerText(), /全球算力网络.*通过验收.*显卡销售达标/)
    await p.setViewportSize({ width: 1280, height: 692 })

    // 跨路线并列时，首位赢家的路线不能盖过本席建成的工程。
    const sharedGrid = structuredClone(built)
    sharedGrid.companies[1].project.eco = 2
    sharedGrid.finish = { winner: 1, victory: 'eco', shared: [1, 0] }
    await save(sharedGrid)
    assert.match(await hero.innerText(), /并列胜出[\s\S]*英伟达 建成了「全球算力网络」/)
    await btn('主菜单').click()
    await btn('返回主菜单').click()
    await btn('产业档案').click()
    await btn(/对局记录/).click()
    const archive = l('dialog .library-main')
    assert.match(await archive.locator('h3').first().innerText(), /英伟达 · 并列胜出/)
    assert.match(await archive.innerText(), /全球算力网络.*11 批显卡/)
    await l('dialog .library-menu button').nth(1).click()
    assert.equal(await archive.locator('h3').first().innerText(), '英伟达 · 商业胜利')

    // 同一场董事会按期初业务给出一个长期方案。改选、撤销和读档都沿用原计划。
    const board = (faction, year = 2027) => {
      let game = newMatch({ ...STANDARD, seed: 'board-11', speed: 1, golden: true, seats: 2 },
        [faction, 1].map((f, i) => ({ faction: f, name: FACTIONS[f].name, bot: i !== 0 })))
      while (yearOf(game) < year) game = resolve(game, [[], []])
      game.companies[0].cash = 1000
      return game
    }
    const apiBoard = board(0, 2020)
    apiBoard.env.decision = DECISIONS.findIndex((d) => d.year === 2020)
    apiBoard.companies[0].models[0].license = 'api'
    await save(apiBoard)
    await btn('董事会决策').click()
    const apiPrompt = await l('.board-meeting .feature-title').innerText()
    assert.match(apiPrompt, /已有 1 款商业 API 在售/)
    assert.match(await l('.board-meeting .note').innerText(), /OpenAI 推出通用文本 API/)
    await p.keyboard.press('Escape')
    await l('.inbox-bell').click()
    assert.ok((await box.innerText()).includes(apiPrompt))
    await btn(/预售调用额度/).click()
    assert.deepEqual((await get()).orders, [{ kind: 'choice', index: 1 }])
    await btn('返回计划').click()
    const chips = board(3)
    await save(chips)
    await btn('董事会决策').click()
    const foundry = l('dialog').getByRole('button', { name: /参股晶圆厂/ })
    assert.doesNotMatch(await l('dialog').innerText(), /免行动|不占行动点|三选一/)
    assert.equal(await l('dialog .board-choice .ap-cost').count(), 0)
    assert.match(await foundry.innerText(), /12 批[\s\S]*投资后可用 880M/)
    await fit('dialog', '晶圆厂投资')
    await checkHelp('投资收益估算', /每批最多节省 10M.*已有库存/)
    await shot('board-foundry')
    await foundry.click()
    assert.deepEqual((await get()).orders, [{ kind: 'choice', index: 0 }])
    assert.equal(await l('.agenda .order .ap-cost').count(), 0)
    await l('.world-strip .news').click()
    await btn(/本轮董事会决策/).click()
    assert.equal(await foundry.getAttribute('aria-pressed'), 'true')
    await btn(/预购闲时算力/).click()
    assert.deepEqual((await get()).orders, [{ kind: 'choice', index: 1 }])
    await p.keyboard.press('Control+z')
    const investment = (await get()).orders
    assert.deepEqual(investment, [{ kind: 'choice', index: 0 }])
    await save(chips, investment)
    await nav('resources')
    await btn('显卡市场').click()
    await btn(/显卡供应/).click()
    assert.match(await l('.supply-columns').innerText(), /已计入备货成本/)
    assert.equal(await l('.supply-card .ap-cost').innerText(), '1')
    assert.ok((await btn(/确认备货/).innerText()).includes((cardTerms(chips, chips.companies[0], 'training').cost - 10) + 'M'))
    await shot('board-supply')
    const cloud = board(0)
    await p.setViewportSize({ width: 1440, height: 900 })
    await save(cloud)
    await btn('董事会决策').click()
    assert.match(await btn(/共建数据中心/).innerText(), /上轮用量[\s\S]*投资后可用 880M/)
    await shot('board-cloud')
    await p.keyboard.press('Escape')
    await p.setViewportSize({ width: 390, height: 844 })
    await l('.inbox-bell').click()
    await fit('.inbox-panel', '待办中的数据中心')
    await shot('board-mobile')
    await box.getByRole('button', { name: /共建数据中心/ }).click()
    assert.deepEqual((await get()).orders, investment)
    await p.keyboard.press('Escape')
    await nav('resources')
    assert.match(await l('body').innerText(), /共建数据中心 \+8.*单位服务成本 −25%/)
    await p.setViewportSize({ width: 1280, height: 720 })
    await save(resolve(cloud, [investment, []]))
    await l('.last-report').click()
    assert.match(await l('dialog').innerText(), /董事会 · 共建数据中心/)
    const acquisition = board(0, 2030)
    acquisition.companies[0].cash = 35
    await p.setViewportSize({ width: 320, height: 568 })
    await save(acquisition)
    await btn('董事会决策').click()
    assert.equal(await btn(/全资收购/).isDisabled(), true)
    assert.match(await btn(/全资收购/).innerText(), /科研 \+48[\s\S]*还差 115M/)
    await fit('dialog', '资金不足的收购方案')
    await shot('board-short')
    await btn(/委托独立评测/).click()
    assert.deepEqual((await get()).orders, [{ kind: 'choice', index: 2 }])

    // 点击询价只能填写草稿。手动报价、改为公开、确认与撤销均沿用原有控件。
    const hardware = newMatch({ ...STANDARD, seed: 'SUPPLY' },
      [3, 0, 4, 1].map((faction, i) => ({ faction, name: FACTIONS[faction].name, bot: i !== 0 })))
    const demand = resolve(hardware, hardware.companies.map(c => c.id
      ? [{ kind: 'launch', design: template(hardware, c, c.id % 4, 1, 0, 'api') }] : []))
    demand.companies[1].sales[0].service = 17
    demand.companies[1].cash = 134
    demand.companies[3].cash = 26
    const asks = cardInquiries(demand, demand.companies[0])
    assert.deepEqual(asks.map(a => a.use), ['service', 'training'])
    const ask = asks[0]
    const openCards = async (game) => {
      await save(game)
      await nav('resources')
      await btn('显卡市场').click()
      await btn(/家同行询价/).click()
    }
    const qualifiedVendor = structuredClone(demand)
    qualifiedVendor.companies[0].sold = 11
    await openCards(qualifiedVendor)
    assert.match(await l('.gpu-heading').innerText(), /已售 11 批/)
    assert.doesNotMatch(await l('.equipment').innerText(), /即可满足/)
    await p.setViewportSize({ width: 1440, height: 900 })
    await openCards(demand)
    assert.match(await l('.gpu-heading').innerText(), /已售 0 \/ 10 批/)
    await btn('增加备货批数').click()
    const row = l('.inquiry-row[data-buyer="1"]')
    await row.click()
    const slider = p.getByRole('slider', { name: '显卡报价' })
    assert.equal(await l('.equipment select').inputValue(), String(ask.buyer))
    assert.equal(await slider.inputValue(), String(ask.budget))
    assert.equal(await l('.gpu-uses [aria-pressed=true]').getAttribute('data-use'), 'service')
    assert.equal(await l('.equipment .numeric strong').innerText(), '1')
    assert.deepEqual((await get()).orders, [])
    await shot('peer-inquiry')
    await slider.press('ArrowRight')
    assert.match(await l('.supply-columns').innerText(), /超过对方的询价预算/)
    await btn('按外部预算填入公开报价').click()
    assert.equal(await l('.equipment select').inputValue(), '-1')
    await p.setViewportSize({ width: 390, height: 844 })
    await row.click()
    await fit('.equipment', '显卡询价')
    await p.waitForFunction(() => {
      const el = document.querySelector('.supply-card')
      const r = el.getBoundingClientRect()
      return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
    })
    await shot('peer-confirm-mobile')
    await l('.supply-card').click()
    const supply = { kind: 'supply', use: ask.use, to: ask.buyer, price: ask.budget, quantity: 1 }
    assert.deepEqual((await get()).orders, [supply])
    assert.equal(await l('.inquiry-row').count(), 0)
    assert.match(await l('.equipment').innerText(), /已加入供货计划[\s\S]*每批成本[\s\S]*仅向 OpenAI 供货/)
    assert.doesNotMatch(await l('.equipment').innerText(), /每轮维护/)
    await p.keyboard.press('Control+z')
    assert.deepEqual((await get()).orders, [])
    const listing = resolve(demand, demand.companies.map(c => c.id ? botOrders(demand, c.id) : [supply]))
    const bought = resolve(listing, listing.companies.map(c => c.id ? botOrders(listing, c.id) : []))
    assert.ok(bought.trades.some(t => t.buyer === ask.buyer && t.vendor === 0 && t.price === ask.budget))

    // 研发和首批备货是一项行动，选方向只改草稿。重载、撤销后仍可重新选择。
    const design = (focus) => l('[data-design="' + focus + '"]')
    const sell = async (game, orders) => {
      await save(game, orders)
      await nav('resources')
      await btn('显卡市场').click()
      await l('.equipment .gpu-heading button').filter({hasText:'显卡供应'}).click()
    }
    await p.setViewportSize({width:1440,height:900})
    const atlas = product(12, 3, 'private')
    atlas.turn = firstTurnOf(atlas, 2020)
    Object.assign(atlas.companies[0], {cluster: 2, pivot: 0, cash: 300})
    atlas.env = createRound(atlas)
    await sell(atlas)
    await l('.gpu-brands [data-brand="nvidia"]').click()
    assert.equal(await l('.gpu-design').count(), 0)
    await l('.gpu-brands [data-brand="ascend"]').click()
    await design('link').click()
    await l('[data-use="service"]').click()
    assert.match(await l('.gpu-art').innerText(), /昇腾 Atlas 2020 · 推理[\s\S]*集群互联/)
    await l('.game-main').evaluate(el=>el.scrollTop=0)
    await shot('ascend')
    await p.setViewportSize({width:320,height:568})
    await design('industry').click()
    await fit('.equipment','昇腾定型')
    await shot('ascend-mobile')
    await l('.supply-card').click()
    const shipment = (await get()).orders[0]
    assert.equal(shipment.brand,'ascend')
    assert.equal(shipment.design,'industry')
    await sell(atlas,[shipment])
    assert.match(await l('.gpu-art').innerText(),/行业适配/)
    await p.keyboard.press('Control+z')
    assert.deepEqual((await get()).orders,[])
    const pangu = product(12,3,'private')
    pangu.companies[0].pivot=1
    Object.assign(pangu.companies[0].models[0],{certified:true,benchmark:'海港电信'})
    Object.assign(pangu.env.tenders[0],{sector:3,threshold:35,reward:30,client:'初阳商社',description:'会议记录'})
    Object.assign(pangu.env.tenders[1],{sector:3,client:'白鹭精工',description:'公文检索'})
    await save(pangu)
    await nav('business')
    const proposal=l('.contract').first()
    const cite=proposal.locator('input[type=checkbox]')
    const option=proposal.locator('.bid-option')
    await option.locator('span').click()
    assert.ok(await cite.isChecked())
    await fit('.contract','盘古案例')
    await shot('pangu-mobile')
    await proposal.getByText('30%',{exact:true}).click()
    assert.ok(await cite.isDisabled())
    await proposal.getByText('10%',{exact:true}).click()
    await p.setViewportSize({width:1280,height:720})
    await l('.game-main').evaluate(el=>el.scrollTop=el.scrollHeight)
    const checkbox=await cite.boundingBox(),caseLabel=await option.locator('span').boundingBox()
    assert.ok(checkbox.width<=20 && checkbox.height<=20 && caseLabel.x-checkbox.x-checkbox.width<=10,'投标选项的勾选框应紧邻文字')
    await shot('pangu')
    assert.match(await proposal.innerText(),/让价 10%，按 20% 评分。合同款只减 10%/)
    assert.match(await proposal.locator('.tender-submit').innerText(), /中标可得 27M/)
    assert.match(await proposal.locator('.act').innerText(), /投标/)
    assert.doesNotMatch(await proposal.locator('.act').innerText(), /27M/)
    await proposal.locator('.act').click()
    assert.deepEqual((await get()).orders,[{kind:'tender',id:0,discount:10,showcase:true}])
    await p.setViewportSize({ width: 1280, height: 720 })
    await sell(demand)
    assert.equal(await design('standard').getAttribute('aria-pressed'), 'true')
    await row.click()
    await design('service').click()
    assert.equal(await slider.inputValue(), String(ask.budget + GPU_PREMIUM))
    assert.match(await l('.gpu-art').innerText(), /推理增强[\s\S]*服务成本 −14%/)
    const cost = cardTerms(demand, demand.companies[0], 'service').cost
    assert.ok((await l('.supply-card').innerText()).includes((cost + GPU_RESEARCH) + 'M'))
    assert.deepEqual((await get()).orders, [])
    await shot('gpu-design')
    await l('.supply-card').click()
    const enhanced = { ...supply, price: ask.budget + GPU_PREMIUM, develop: true }
    assert.deepEqual((await get()).orders, [enhanced])
    await sell(demand, [enhanced])
    assert.match(await l('.equipment').innerText(), /含一次性研发费/)
    await p.keyboard.press('Control+z')
    assert.deepEqual((await get()).orders, [])
    await design('training').click()
    assert.equal(await l('.gpu-uses [aria-pressed=true]').getAttribute('data-use'), 'training')
    assert.match(await l('.gpu-art').innerText(), /训练增强[\s\S]*算力 \+4/)
    await design('standard').click()
    assert.doesNotMatch(await l('.gpu-art').innerText(), /增强/)
    await sell(bought)
    assert.equal(await l('.gpu-design').count(), 0)

    // 只在换代前一轮可抢先备货。常规款仍是当前型号，付费研发才会换到新型号。
    let eve = bought
    while (eve.turn < 7) eve = resolve(eve, [[], [], [], []])
    await sell(eve)
    assert.match(await l('.gpu-design').innerText(), /P100.*抢先研发/)
    assert.match(await l('.gpu-art').innerText(), /K20/)
    await design('training').click()
    assert.match(await l('.gpu-art').innerText(), /P100 · 训练增强/)
    await shot('gpu-early')
    await p.setViewportSize({ width: 320, height: 568 })
    await design('service').click()
    await fit('.gpu-design', '抢先研发')
    assert.match(await l('.supply-card').innerText(), /研发并备货.*推理增强/)
    await p.waitForFunction(() => {
      const r = document.querySelector('.supply-card').getBoundingClientRect()
      return r.top >= 0 && r.bottom <= document.querySelector('.dock').getBoundingClientRect().top
    })
    await l('.supply-card').click()
    assert.equal((await get()).orders[0].develop, true)

    const remaining = structuredClone(demand)
    const terms = cardTerms(remaining, remaining.companies[0], ask.use)
    remaining.companies[0].stock = { use: ask.use, generation: terms.generation, cost: terms.cost,
      quantity: 2, price: bounds(terms).max, to: -1, turn: 0 }
    await p.setViewportSize({ width: 1280, height: 692 })
    await openCards(remaining)
    await row.click()
    assert.match(await l('.supply-columns').innerText(), /全部库存为对方保留/)
    await l('.quote-card').click()
    assert.deepEqual((await get()).orders, [{ kind: 'quote', to: 1, price: ask.budget }])
    assert.match(await l('.equipment').innerText(), /库存下轮起按新价出售/)
    await btn('撤销供货计划').click()
    assert.deepEqual((await get()).orders, [])
    assert.ok(await row.isVisible())

    company.market = 317
    company.project.market = 1
    const last = resolve(race, [[{ kind: 'project', path: 'market' }],
      [{ kind: 'statement', move: 'friend', to: 0 }], [], []])
    assert.equal(last.finish.victory, 'market')
    assert.ok(last.reports[0].lines.some((line) => line.text.includes('下轮可在商务会馆答复')))
    await save(last)
    assert.equal(await hero.locator('.compute-grid-art').count(), 0)
    await btn('末轮简报').click()
    assert.match(await l('.final-outcome h3').innerText(), /商业胜利/)
    assert.match(await l('.final-outcome p').innerText(), /全球云平台.*通过验收.*排名达标/)
    assert.doesNotMatch(await l('dialog').innerText(), /下轮|新一轮|希望与你宣布友好|查看胜利工程/)
    assert.equal(await l('.report-body').getByText(/通过验收/).count(), 1)
    await shot('final-report')
    await l('dialog .tabs').getByRole('button', { name: '领域复盘' }).click()
    await l('.trial').waitFor()
    assert.doesNotMatch(await l('dialog').innerText(), /去市场定价|下次结算|加入本轮计划/)
    await btn('经营明细').click()
    await l('.cash-breakdown').waitFor()
    await btn('返回结局').click()
    for (const method of ['Escape', '关闭']) {
      await btn('末轮简报').click()
      if (method === 'Escape') await p.keyboard.press('Escape')
      else await l('dialog').getByRole('button', { name: '关闭', exact: true }).click()
      await btn('查看棋盘').waitFor()
    }
    await btn('查看棋盘').click()
    assert.equal(await l('.plan-toggle').innerText(), '对局结束')
    assert.equal(await l('.ap-blips, .map-center.pending').count(), 0)
    await shot('finished-campus')
    await l('.mini-report').click()
    await btn('关闭简报').click()
    assert.equal(await l('dialog[open]').count(), 0)
    await btn('查看结局').click()
    await btn('末轮简报').waitFor()
    assert.deepEqual(errors, [])
    console.log('五家转型控件、黄金开局、免费体验比例、待办、董事会投资与改选、自动定价和手动调价、蒸馏、竞聘、共享数据、同行询价与定向采购、显卡代际研发、商业胜利双路径、全球算力网络、动态立项门槛、末轮简报、旧计划恢复与 7 种视口通过')
  } finally {
    await browser.close()
  }
}
run().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
