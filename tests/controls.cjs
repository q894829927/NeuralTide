// 使用同一套游戏控件驱动离线和联机对局，命令只通过界面下达。
const { preview, queue } = require('../src/game/plan.ts')
const { TECH } = require('../src/game/research.ts')
const { ROUTE_KEYS } = require('../src/game/catalog.ts')
module.exports = function controls(p, id, shot = async () => {}) {
  const l = (s) => p.locator(s),
    c = (s) => l(s).first().click()
  const btn = (name, el = p) =>
    el
      .getByRole('button', { name, exact: typeof name === 'string' })
      .first()
      .click()
  const nav = async (i, tab) => {
    await l('.dock nav button').nth(i).click()
    if (tab !== undefined) await l('.page-head .tabs button').nth(tab).click()
  }
  const setPrice = async (el, val) => {
    const input = typeof el === 'string' ? l(el) : el
    await input.focus()
    await input.press('Home')
    for (let k = 3; k < val; k++) await input.press('ArrowRight')
  }
  const select = async (e, v) => {
    const el = typeof e === 'string' ? l(e) : e
    await el.selectOption({ value: String(v) })
  }
  const act = async (a, g, old) => {
    const me = preview(g, id, old).me
    switch (a.kind) {
      case 'policy':
        await c('.corp')
        await btn(
          /切换/,
          l('.policy-list>div').nth(['normal', 'focus', 'service', 'commons', 'lean'].indexOf(a.value))
        )
        break
      case 'choice':
        await c('.world-strip .news')
        await btn(/本轮董事会决策/)
        await l('dialog .tile-btn').nth(a.index).click()
        break
      case 'vote':
        await nav(6)
        await btn(/产业议会表决/)
        await l('dialog .tile-btn').nth(g.env.ballot.indexOf(a.value)).click()
        break
      case 'propose':
      case 'accept': {
        await nav(5, 1)
        const other = a.from ?? a.to
        const el = l('.business-page .cols.two>.panel').nth(other > id ? other - 1 : other)
        const renewing = g.pacts.some(o => (o.from === id && o.to === other) || (o.from === other && o.to === id))
        if (a.kind === 'propose' && !renewing) {
          await select(el.getByLabel(/合作方式/), a.deal)
          await select(el.getByLabel(/附带签约金/), a.bonus ?? 0)
        }
        await btn(a.kind === 'accept' ? /接受邀请|同意续约/ : /发起合作|邀请续约/, el)
        break
      }
      case 'pivot':
        await c('.corp')
        await l('dialog .cols .act').nth(a.index).click()
        break
      case 'consult':
      case 'finance':
        await c('.metric-0')
        await btn(a.kind === 'consult' ? /承接技术咨询/ : /融资 \+/, l('dialog.finance-modal'))
        break
      case 'project':
        await nav(7)
        await l('.path-card').nth(ROUTE_KEYS.indexOf(a.path)).locator(a.hearing ? '.project-hearing' : '.project-plain').click()
        break
      case 'research': {
        await nav(1)
        const t = TECH[a.tech]
        await l('.tree-switch button')
          .nth(t.level >= 5 ? 1 : 0)
          .click()
        if (await l('.branch-switch').isVisible()) await l('.branch-switch button').nth(t.branch).click()
        await c('.tech-grid [data-tech="' + t.id + '"]')
        if (a.publish) await l('.tech-actions input[type=checkbox]').check()
        await c('.tech-actions .primary')
        break
      }
      case 'lab':
      case 'study':
        await nav(1, 1)
        await btn(a.kind === 'lab' ? /扩建研究所/ : /投入 7M/)
        break
      case 'paper': {
        await nav(1, 2)
        await l('.research-page-in .cols.three section')
          .nth(a.topic)
          .locator('.act')
          .nth(a.published ? 1 : 0)
          .click()
        await shot('paper')
        break
      }
      case 'city': {
        await nav(5, 3)
        await l('.city-node').nth(a.index).click()
        await l('.city-invest button').nth(a.tier).click()
        await shot('cities')
        await c('.city-inspector .act')
        break
      }
      case 'statement': {
        await nav(5, 4)
        await select('.diplomacy .contact select', a.to)
        await shot('diplomacy')
        await c('.diplomacy .act-' + a.move)
        break
      }
      case 'buyCard': {
        await nav(3, 3)
        await c('[data-vendor="' + a.vendor + '"]')
        await select('.equipment select', a.slot)
        await shot('cardshop')
        await c('.buy-card')
        break
      }
      case 'quote':
      case 'supply':
      case 'withdraw': {
        await nav(3, 3)
        await l('.equipment .gpu-heading button').nth(1).click()
        if (a.kind === 'withdraw') {
          await c('.withdraw-card')
          break
        }
        if (a.kind === 'supply') {
          const brand = l('[data-brand="' + (a.brand || 'nvidia') + '"]')
          if (await brand.count()) await brand.click()
          await c('[data-use="' + a.use + '"]')
          if (a.develop) await c('[data-design="' + a.use + '"]')
          if (a.design) await c('[data-design="' + a.design + '"]')
          for (let j = 1; j < a.quantity; j++) await btn('增加备货批数')
        }
        await select('.equipment select', a.to)
        const slider = l('input[aria-label="显卡报价"]')
        const original = +(await slider.inputValue())
        for (let j = 0; j < Math.abs(a.price - original); j++)
          await slider.press(original > a.price ? 'ArrowLeft' : 'ArrowRight')
        if (+(await slider.inputValue()) !== a.price) throw Error('显卡报价不一致')
        await shot('manufacture')
        await c(a.kind === 'supply' ? '.supply-card' : '.quote-card')
        break
      }
      case 'host': {
        await nav(3, 2)
        await btn('租价 ' + a.rate + '%')
        const val = Number(await l('.resources-page .numeric strong').innerText())
        for (let j = val; j > a.units; j--) await btn('减少挂牌量')
        await btn(/挂牌出售 .* 点算力/)
        break
      }
      case 'listModel':
        await nav(2, 1)
        await c('[data-version="' + a.source + '"]')
        await btn(/托管上架/)
        break
      case 'refresh':
        await nav(4)
        await l('.sector-rail button').nth(a.sector).click()
        await btn(/更新知识库/)
        break
      case 'reserveCluster':
        await nav(3)
        await btn(/预订扩建/)
        break
      case 'publishArchive': {
        await nav(2, 2)
        const entry = me.retired.find((m) => m.id === a.model)
        await l('.model-index').getByText(entry.name, { exact: true }).first().click()
        await btn(/开放旧版/)
        break
      }
      case 'launch': {
        await nav(2)
        if (await l('.quick-plans').count()) await btn('专家微调')
        const d = a.design
        await l('.sector-rail button').nth(d.sector).click()
        await l('input[aria-label="模型名称"]').fill(d.name)
        await select(l('.studio-editor select').nth(0), d.arch)
        await select(l('.studio-editor select').nth(1), d.method)
        await l('.sizes button').nth(d.size).click()
        const amounts = await l('.mix-grid strong').allTextContents()
        for (const sign of [-1, 1])
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < (d.data[i] - Number(amounts[i])) * sign; j++)
              await l('.mix-grid>div')
                .nth(i)
                .locator('button')
                .nth(sign > 0 ? 1 : 0)
                .click()
        if (d.base) await select(l('.studio-editor select').nth(2), d.base)
        await l('.licensing button').nth(['api', 'open', 'private'].indexOf(d.license)).click()
        if (d.operation) await l('.studio-summary .bid-option input').check()
        await setPrice('input[aria-label="发布报价"]', d.price)
        await c('button.launch')
        break
      }
      case 'program': {
        await nav(4, 2)
        const endpoint = a.endpoint || (a.service === 'off' && me.program?.endpoint)
        await c('[data-program="' + (endpoint ? 'endpoint' : a.service) + '-' + a.sector + '"] .act')
        break
      }
      case 'swarm':
      case 'privateCloud': {
        await nav(4, 1)
        const sector = a.sector === -1 ? me.privateCloud : a.sector
        const row = l('.portfolio-product[data-sector="' + sector + '"]')
        await btn(a.kind === 'swarm' ? /深度研究/ : /端云协同|改选该产品/, row)
        break
      }
      case 'price':
      case 'release':
      case 'promote':
      case 'audit':
        await nav(4)
        await l('.sector-rail button').nth(a.sector).click()
        if (a.kind === 'price') {
          await setPrice('input[aria-label="调整报价"]', a.value)
          await btn(/确认调价/)
        } else await btn(a.kind === 'release' ? /转为开源/ : a.kind === 'audit' ? /申请可靠性认证/ : /推广 3 轮/)
        break
      case 'retire':
        await nav(4, 1)
        await btn(
          /下架/,
          l('.market-page section>.stack').nth(me.models.findIndex((x) => x.sector === a.sector))
        )
        break
      case 'center':
        await nav(3)
        await c('[data-center="' + a.option + '"] .act')
        break
      case 'recruit': {
        await nav(3, 1)
        const el = l('[data-recruit="' + a.talent + '"]')
        const base = Number(await el.locator('.numeric strong').innerText())
        for (let i = base; i < a.amount; i++) await el.locator('.numeric button').last().click()
        await el.locator('.act').click()
        break
      }
      case 'retain':
        await nav(3, 1)
        await c('[data-retain="' + a.talent + '"] .act')
        break
      case 'pricing':
      case 'routing':
        await nav(4)
        await l('.sector-rail button').nth(a.sector).click()
        if (a.kind === 'pricing') await select('.price-settings select', a.policy)
        else await c('.routing-choice .act')
        break
      case 'bid': {
        await nav(3, a.which === 'compute' ? 0 : 1)
        const el = l('.auction-bid').nth(a.which === 'compute' ? 0 : g.env.talent.indexOf(a.target))
        const value = Number(await el.locator('strong').innerText())
        for (let i = 0; i < Math.abs(a.amount - value); i++)
          await el
            .locator('.numeric button')
            .nth(a.amount > value ? 1 : 0)
            .click()
        await el.locator('.act').click()
        break
      }
      case 'expand':
      case 'lease':
      case 'sellCluster':
        await nav(3)
        await btn(a.kind === 'expand' ? /扩建 \d+M/ : a.kind === 'lease' ? /短租/ : /回售一组/)
        break
      case 'meetup':
        await nav(5, 2)
        if (a.recommend) await select('[aria-label="开发者日推荐模型"]', a.recommend)
        await btn(/举办活动/)
        break
      case 'tender': {
        await nav(5)
        const el = l('.contract').nth(a.id)
        await btn(a.discount + '%', el)
        if (a.outsource || a.showcase || a.swarm) await el.locator('input[type=checkbox]').check()
        await el.locator('.act').click()
        break
      }
      case 'sponsor':
        await nav(6)
        await l('.front-cards .act').nth(a.index).click()
        break
      case 'createStandard':
        await nav(6, 2)
        await l('.market-grid input').fill(a.name)
        await select('.market-grid select', a.family)
        await btn(/发起协议/)
        break
      case 'join': {
        await nav(6, 2)
        const panels = l('.market-grid>.stack').first().locator('.panel')
        await panels
          .filter({ hasText: g.industry.standards.find((x) => x.founder === a.founder).name })
          .first()
          .locator('.act')
          .click()
        break
      }
      case 'trial': {
        await nav(6, 1)
        const el = l('.test-card').nth(a.test)
        await select(el.locator('select'), a.sector)
        await el.locator('.act').click()
        break
      }
      default:
        throw Error('没覆盖 ' + a.kind)
    }
    return queue(old, a)
  }
  return { c, l, btn, nav, select, act }
}
