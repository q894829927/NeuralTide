import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FACTIONS, STANDARD } from '../src/game/catalog'
import { newMatch, resolve } from '../src/game/engine'
import { forecast, template, buildModel, effects, modelAppeal, priceRate } from '../src/game/economy'
import {
  communityJobs,
  fitProject,
  proposal,
  programFee,
  programReason,
  recommendProgram,
} from '../src/game/programs'
import { FAMILIES, suggestNames, suggestedName } from '../src/game/modelNames'
import { preview, queue } from '../src/game/plan'
import { cloudScore } from '../src/game/cloud'
import type { Match, Action, License, Service } from '../src/game/types'
const create = () =>
  newMatch(
    { ...STANDARD, seed: 'PROGRAM-41', seats: 4 },
    [0, 6, 21, 3].map((faction) => ({ name: FACTIONS[faction].name, faction, bot: false }))
  )
const next = (g: Match, ...orders: Action[][]) =>
  resolve(
    g,
    g.companies.map((c) => orders[c.id] || [])
  )
const train = (g: Match, id: number, sector: number, license: License, size = 1): Action => ({
  kind: 'launch',
  design: template(g, g.companies[id], sector, size, 0, license),
})
const run = (service: Service | 'off', sector: number): Action => ({ kind: 'program', service, sector })

test('免费体验扩大覆盖面，改变平均单价。切换、停止和被替换的版本按本轮实际计划收费', () => {
  const g = create()
  const first = train(g, 0, 1, 'api')
  const regular = preview(g, 0, [first]),
    free = preview(g, 0, [first, run('free', 1)])
  assert.equal(free.ap, regular.ap)
  assert.equal(free.me.cash, regular.me.cash)
  const sale = forecast(g, free.me)
  assert.ok(sale.sales[0].units > forecast(g, regular.me).sales[0].units)
  assert.equal(sale.upkeep, forecast(g, regular.me).upkeep + 1)
  assert.equal(priceRate(free.me.models[0], sale), free.me.models[0].price * 0.7)
  const before = JSON.stringify(g)
  const a = next(g, [first, run('free', 1)])
  assert.equal(JSON.stringify(g), before)
  // 当轮首发刷新行业纪录时，市场按评测后的声誉成交。
  assert.equal(a.reports[0].profit, forecast(g, { ...free.me, rep: a.companies[0].rep }).profit)
  assert.equal(next(a).reports[0].profit, forecast(a, a.companies[0]).profit)
  assert.equal(a.reports[0].upkeep, sale.upkeep)
  assert.equal(a.log.find((e) => e.title === '专项计划')?.text, 'OpenAI 为搜索助手启动「公开体验」')
  assert.ok(a.reports[0].lines.some((r) => r.text.includes('搜索助手「公开体验」本轮维护费为 1M')))
  assert.equal(programFee(JSON.parse(JSON.stringify(a)).companies[0]), 1)
  const b = next(a, [train(a, 0, 1, 'api')])
  assert.equal(b.companies[0].program?.start, 0)
  const c = next(b, [train(b, 0, 3, 'api'), run('priority', 3)])
  const m = c.companies[0],
    enterprise = m.models.find((x) => x.sector === 3)!
  assert.equal(programFee(m), 3)
  assert.equal(priceRate(enterprise, effects(c, m)), enterprise.price * 1.15)
  assert.equal(priceRate(m.models[0], effects(c, m)), m.models[0].price)
  const stopped = next(c, [run('off', 3)])
  assert.equal(programFee(stopped.companies[0]), 0)
  assert.ok(stopped.reports[0].lines.some((r) => r.text === '专项计划已结束，不再收取维护费。'))
  assert.equal(programFee(next(c, [{ kind: 'retire', sector: 3 }]).companies[0]), 0)
  assert.equal(programFee(next(c, [{ kind: 'release', sector: 3 }]).companies[0]), 0)
  assert.equal(programFee(next(c, [train(c, 0, 3, 'private')]).companies[0]), 0)
  assert.ok(preview(c, 0, [run('free', 1), { kind: 'release', sector: 1 }]).error)
  assert.ok(preview(c, 0, [run('free', 1), train(c, 0, 1, 'open')]).error)
  assert.equal(programFee(c.companies[0]), 3)
  assert.ok(modelAppeal(c, m, enterprise) > modelAppeal(c, { ...m, program: undefined }, enterprise))
})
test('专项指令校验渠道、产品、重复切换和异常参数，资金紧张时电脑结束计划', () => {
  const g = create()
  const a = next(g, [train(g, 0, 1, 'api'), train(g, 0, 4, 'open')])
  const valid = run('free', 1)
  for (const x of [
    run('off', 1),
    run('free', 2),
    run('priority', 1),
    run('priority', 4),
    run('support', 1),
    run('support', 8),
    run('support', 1.1),
    run('support', -1),
    run('constructor' as Service, 1),
  ])
    assert.ok(preview(a, 0, [x]).error)
  assert.ok(preview(a, 0, [valid, run('support', 4)]).error)
  const planned = preview(a, 0, queue([valid], run('support', 4)))
  assert.ok(!planned.error)
  assert.equal(planned.me.program?.sector, 4)
  assert.equal(planned.ap, 3)
  assert.ok(programReason(planned.me, 4, 'support'))
  assert.deepEqual(recommendProgram({ ...a, turn: 10 }, { ...planned.me, cash: 5 }, 'eco'), run('off', 4))
  assert.equal(cloudScore(a.companies[2], 7), 3.5)
  assert.equal(cloudScore(a.companies[2], 16), 5)
  assert.equal(cloudScore(a.companies[0], 16), 2)
})
test('社区开发者先看设备和任务，再看维护与开发者日。旧版本保留资格，衍生研究实际到账', () => {
  const g = create()
  assert.deepEqual(communityJobs(g), [])
  const jobs = communityJobs({ ...g, turn: 1 }),
    job = jobs[0]
  assert.deepEqual(jobs, communityJobs({ ...g, turn: 1 }))
  assert.equal(jobs.length, 2)
  assert.notEqual(jobs[0].sector, jobs[1].sector)
  const a = next(g, [train(g, 0, job.sector, 'open', 0)])
  const old = a.companies[0],
    m = old.opened[0]
  assert.equal(old.communityForks, undefined)
  const support = run('support', job.sector)
  const supported = preview(a, 0, [support]).me
  const base = proposal(a, old, job)!,
    service = proposal(a, supported, job, true)!
  assert.equal(Math.round((service.value - base.value) * 10), 90)
  assert.equal(fitProject(a, old, { ...m, size: 2 }, { ...job, limit: 1 }, false), undefined)
  assert.ok(fitProject(a, supported, { ...m, size: 2 }, { ...job, limit: 1 }, false))
  const another = jobs[1],
    late = preview(a, 1, [train(a, 1, another.sector, 'open', 0)]).me
  assert.equal(proposal(a, late, another), undefined)
  const saved = JSON.stringify(a)
  const b = next(a, [support], [train(a, 1, another.sector, 'open', 0)])
  assert.equal(JSON.stringify(a), saved)
  assert.equal(b.companies[0].communityForks, 1)
  assert.equal(b.companies[0].forks, 0)
  assert.equal(b.companies[1].communityForks || 0, 0)
  assert.equal(b.community!.length, 1)
  assert.equal(b.community![0].model, m.id)
  assert.equal(b.reports[0].science, effects(a, supported).lab + 1)
  assert.equal(b.companies[0].science, old.science + b.reports[0].science)
  const c = next(a, [{ kind: 'retire', sector: job.sector }])
  assert.equal(c.companies[0].communityForks, 1)
  assert.equal(c.companies[0].models.length, 0)
  const tie = {
    ...a,
    companies: a.companies.map((x) => (x.id === 1 ? { ...x, opened: [{ ...m, id: '1-tie', owner: 1 }] } : x)),
  }
  assert.deepEqual(next(tie).community, next(tie).community)
})
test('30 家产品系列按年份、领域和规模命名。保留自定名，避开在售与退役的同名版本', () => {
  const g = create()
  assert.equal(FAMILIES.length, FACTIONS.length)
  assert.equal(FACTIONS.length, 30)
  for (const [faction, series] of FAMILIES.entries()) {
    const c = { ...g.companies[0], faction }
    assert.ok(series.length)
    for (let turn = 0; turn < 48; turn++) {
      const when = 2012 + turn / 2
      const d = { sector: turn % 5, size: turn % 4 }
      const names = suggestNames({ ...g, turn }, c, d)
      assert.ok(names.length > 0)
      for (const s of names) {
        assert.ok(s.length <= 24 && s.trim() === s)
        const model = series.find(([, name]) => name === s)
        if (model) assert.ok(model[0] <= when, s + ' / ' + when)
      }
    }
  }
  const name = (faction: number, turn: number, sector: number, size: number) =>
    suggestedName({ ...g, turn }, { ...g.companies[0], faction }, { sector, size })
  assert.equal(name(0, 25, 1, 0), 'GPT-4o mini')
  assert.equal(name(0, 29, 1, 2), 'GPT-6.3 Astra')
  assert.equal(name(4, 29, 4, 3), 'Claude Opus 5.6')
  assert.equal(name(5, 26, 4, 1), 'DeepSeek-R1')
  assert.equal(name(6, 27, 4, 3), 'Qwen3-Coder')
  const p = template(g, g.companies[0], 1, 1)
  const made = buildModel(g, g.companies[0], { ...p, name: '北辰 1.0' })
  assert.equal(made.name, '北辰 1.0')
  const options = suggestNames(
    g,
    {
      ...g.companies[0],
      models: [{ ...made, name: p.name }],
      retired: [{ ...made, name: suggestNames(g, g.companies[0], p)[1], retired: 0 }],
    },
    p
  )
  assert.ok(!options.includes(p.name) && !options.includes(suggestNames(g, g.companies[0], p)[1]))
})
