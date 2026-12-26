// 离线指南引用正式开局算法，显示第一个经营回合可见的资料。
import { FACTIONS, LICENSE, SCENARIOS, STANDARD, TALENTS } from '../src/game/catalog'
import { newMatch } from '../src/game/engine'
import { TECH, techInfo, BOOST, slotId } from '../src/game/research'
import { BRANCHES as FIELDS, COLORS } from '../src/game/catalog'
import { READINGS } from '../src/game/researchNotes'
import { effects } from '../src/game/economy'
import { studyPaths } from '../src/game/studyPaths'
import { customers } from '../src/game/demand'
import { fundingClimate } from '../src/game/industry'
import { CITIES, BRANCHES } from '../src/game/cities'
import { safeName, maxBy } from '../src/game/math'
import { NEWS } from '../src/game/world'
import type { Scenario } from '../src/game/types'

const byId = (id: string) => document.getElementById(id)!
const select = (id: string) => byId(id) as HTMLSelectElement
const input = (id: string) => byId(id) as HTMLInputElement
const form = byId('worlds') as HTMLFormElement

function view(index: number) {
  const field = input('seed' + index)
  const seed = safeName(field.value, 24)
  const area = byId('world' + index)
  area.replaceChildren()
  if (!seed) {
    area.textContent = '填写一个种子，查看这个世界的开局。'
    return
  }
  const seats = Number(select('worldSeats').value)
  const scenario = select('worldMode').value as Scenario
  const faction = Number(select('worldFirm').value)
  const g = newMatch({ ...STANDARD, scenario, seats, seed }, [
    { name: FACTIONS[faction].name, faction, bot: false },
  ])
  const news = NEWS[g.env.news]
  const funding = fundingClimate(g)
  const buyers = customers(g)
  const largest = maxBy(
    g.env.demand.map((_, i) => i),
    (i) => g.env.demand[i]
  )!
  const best = buyers[largest]

  function element<K extends keyof HTMLElementTagNameMap>(tag: K, text: string, parent: HTMLElement = area) {
    const x = document.createElement(tag)
    x.textContent = text
    parent.appendChild(x)
    return x
  }
  element('h3', seed + ' · ' + news.title)
  element('p', news.text).className = 'note'
  const facts = element('dl', '')
  function row(label: string, text: string) {
    element('dt', label, facts)
    element('dd', text, facts)
  }
  row('资本', funding.name)
  row('算力', '补租 ' + g.env.spot + 'M / 点，拍卖 ' + g.env.lot + ' 点，底价 ' + g.env.floor + 'M')
  row('最大市场', best.name + ' · ' + best.buyer.name + '偏好' + LICENSE[best.buyer.license].name)
  row('候选专家', g.env.talent.map((i) => TALENTS[i].name).join('、') || '暂无')
  row('招标方', g.env.tenders.map((t) => t.client).join('、'))
  row(
    '对手',
    g.companies
      .slice(1)
      .map((c) => c.name)
      .join('、')
  )
  const extra = element('details', '')
  element('summary', '查看技术、买家和分部', extra)
  function note(k: string, values: string[]) {
    element('h4', k, extra)
    element('p', values.join('、'), extra)
  }
  note(
    '本局采用的 8 项备选技术',
    g.available.filter((id) => TECH[id].option).map((id) => TECH[id].name)
  )
  note(
    '保留原技术的另 7 个位置',
    g.available.filter((id) => TECH[id + '.1']).map((id) => TECH[id].name)
  )
  note(
    '12 项研究热点 · 科研费用减 15%',
    g.insights.map((id) => TECH[id].name)
  )
  element('h4', '2012 年的客户偏好', extra)
  for (const { name, buyer } of buyers)
    element('p', name + '　' + buyer.name + ' · ' + LICENSE[buyer.license].name, extra)
  element('h4', '城市与分部 · 2016 年起可竞标', extra)
  for (const item of g.cities) {
    element(
      'p',
      CITIES[item.index] + '　' + buyers[item.sector].short + ' · ' + BRANCHES[item.type].name,
      extra
    )
  }
}
function refresh() {
  view(0)
  view(1)
}
for (const [id, mode] of Object.entries(SCENARIOS)) select('worldMode').add(new Option(mode.name, id))
select('worldSeats').value = '8'
form.onsubmit = (e) => {
  e.preventDefault()
  refresh()
}
form.onchange = refresh
byId('rollWorld').onclick = () => {
  for (const i of [0, 1]) input('seed' + i).value = Math.random().toString(36).slice(2, 9).toUpperCase()
  refresh()
}
refresh()
// 用选中世界的实际技术和正式规则生成查询结果。切换种子时保留所选分支与阶数。
const lookup = byId('study') as HTMLFormElement
const techPanel = byId('lookup-panel')
const branchBox = byId('study-branches')
const techBox = byId('study-techs')
const back = byId('study-back')
const visited: string[] = []
const roman = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ', 'Ⅹ']
let selected = '0.5'
function studyButton(parent: HTMLElement, text: string, action: () => void) {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = text
  b.onclick = action
  parent.append(b)
  return b
}
function jump(key: string) {
  if (selected === key) return
  visited.push(selected)
  selected = key
  showStudy()
}
function showStudy() {
  const seed = safeName(input('study-seed').value, 24)
  techPanel.replaceChildren()
  branchBox.replaceChildren()
  techBox.replaceChildren()
  back.hidden = !visited.length
  if (!seed) {
    techPanel.textContent = '填入世界种子，查看本局的研究路线。'
    return
  }
  const faction = Number(select('study-firm').value)
  const speed = Number(select('study-speed').value) as 1 | 2 | 3
  const g = newMatch({ ...STANDARD, seed, speed }, [{ name: FACTIONS[faction].name, faction, bot: false }])
  const company = g.companies[0]
  const chosen = (key: string) => TECH[g.available.find((id) => slotId(id) === key)!]
  const t = chosen(selected)
  const discount = effects(g, company).research
  const info = techInfo(g, company, t, discount)
  const reading = READINGS[t.id]
  techPanel.parentElement!.style.setProperty('--route', COLORS[t.branch])
  FIELDS.forEach((field, i) => {
    const button = studyButton(branchBox, field, () => jump(i + '.' + t.level))
    button.setAttribute('aria-pressed', String(i === t.branch))
  })
  for (const id of g.available) {
    const n = TECH[id]
    if (n.branch !== t.branch) continue
    const button = studyButton(techBox, '', () => jump(slotId(id)))
    button.dataset.tech = id
    button.setAttribute('aria-pressed', String(id === t.id))
    const level = document.createElement('small')
    level.textContent = roman[n.level]
    button.append(level, n.name)
    if (g.insights.includes(id)) {
      const hot = document.createElement('em')
      hot.textContent = '✦'
      hot.title = '本局热点'
      button.append(hot)
    }
  }
  function add(tag: string, content: string, el: HTMLElement = techPanel) {
    const x = document.createElement(tag)
    x.textContent = content
    el.append(x)
    return x
  }
  const head = add('div', '')
  head.className = 'head'
  add('h3', t.name, head)
  add('span', info.cost + ' 科研 · 1 行动' + (info.hot ? ' · 热点 −15%' : ''), head)
  add('p', t.explanation)
  add('p', t.detail).className = 'benefit'
  const prior = (keys: string[], label: string) => {
    const line = add('div', label + '　')
    line.className = 'pathway'
    keys.forEach((key, i) => {
      if (i) line.append(' ＋ ')
      studyButton(line, chosen(key).name, () => jump(key))
    })
  }
  if (t.requires.length) {
    add('h4', info.bridge.length ? '选一组前置技术' : '前置技术')
    prior(t.requires, '直达')
    if (info.bridge.length) prior(info.bridge, '交叉　科研 +12%')
  } else add('h4', '起步技术，可直接研究')
  if (info.tests.length) {
    const title = info.tests.length === 1 ? '研究指标' : info.requireBoth ? '两项都要达标' : '任选一项达标'
    add(
      'div',
      title + '　' + info.tests.map((q) => q.label + ' ≥ ' + q.goal).join(info.requireBoth ? ' 且 ' : ' 或 ')
    ).className = 'measure'
  } else if (t.requires.length) add('p', '学会前置技术后即可投入科研。')
  add('p', '启发　' + BOOST[t.boost][0] + '，科研消耗减少 28%。')
  const note = add('p', '')
  note.className = 'source'
  const link = add('a', reading.title + ' ↗', note) as HTMLAnchorElement
  link.href = reading.url
  link.rel = 'noreferrer'
  link.target = '_blank'
  note.append('　' + reading.note)
  if (t.level >= 2) {
    const plans = studyPaths(g, company, t, discount)
    const details = add('details', '')
    add('summary', plans.length > 1 ? '比较从零起步的两条研究路线' : '从零起步的研究步骤', details)
    for (const plan of plans) {
      add(
        'h4',
        (plan.cross ? '交叉研究' : '常规研究') + '　' + plan.steps.length + ' 步 · ' + plan.cost + ' 科研',
        details
      )
      const row = add('div', '', details)
      for (const [i, step] of plan.steps.entries()) {
        if (i) row.append(' → ')
        if (step.t === t) row.append(step.t.name)
        else studyButton(row, step.t.name, () => jump(slotId(step.t.id)))
      }
    }
  }
}
byId('study-demo').onclick = () => {
  input('study-seed').value = 'AURORA4'
  select('study-firm').value = '0'
  select('study-speed').value = '1'
  visited.length = 0
  selected = '0.5'
  showStudy()
  techPanel.querySelector('details')!.open = true
  techPanel.scrollIntoView({ block: 'center' })
}
lookup.onchange = showStudy
lookup.onsubmit = (e) => {
  e.preventDefault()
  showStudy()
}
back.onclick = () => {
  if (visited.length) {
    selected = visited.pop()!
    showStudy()
  }
}
showStudy()
