import assert from 'node:assert/strict'
import { test } from 'node:test'
import { newMatch, resolve } from '../src/game/engine'
import { buildModel, template } from '../src/game/economy'
import { techInfo, TECH, slotId, researchRecords, BRIDGES } from '../src/game/research'
import { studyPaths } from '../src/game/studyPaths'
import { READINGS } from '../src/game/researchNotes'
import { STANDARD } from '../src/game/catalog'
import { preview } from '../src/game/plan'
import type { Config, Match, Action } from '../src/game/types'

const begin = (seed = 'AURORA4', speed: Config['speed'] = 1) =>
  newMatch({ ...STANDARD, seed, difficulty: 'easy', seats: 8, speed }, [
    { faction: 0, name: 'OpenAI', bot: false },
  ])
const key = (g: Match, slot: string) => g.available.find((id) => slotId(id) === slot)!
const study = (tech: string): Action => ({ kind: 'research', tech })

test('八席新锐快速局，2012 年用剩余 12 点科研连续攻克生成对抗网络', () => {
  const g = begin()
  const plan = preview(g, 0, [study('0.0')])
  assert.equal(plan.me.science, 12)
  assert.equal(techInfo(g, plan.me, TECH['0.1']).cost, 10)
  const actions = [study('0.0'), study('0.1')]
  const ready = preview(g, 0, actions)
  assert.equal(ready.error, undefined)
  assert.equal(ready.me.science, 2)
  assert.equal(preview(g, 0, [...actions, study('1.0')]).error, '还需 5 点科研')
  assert.equal(ready.ap, 1)
  assert.deepEqual(ready.me.techs, ['0.0', '0.1'])
  assert.equal(g.turn, 0)
  assert.deepEqual(g.companies[0].techs, [])
  assert.match(preview(g, 0, actions.slice(1)).error!, /卷积网络/)
  const next = resolve(
    g,
    g.companies.map((c) => (c.id ? [] : actions))
  )
  assert.deepEqual(next.founders['0.1'], [0])
})

test('只改变年份，全部 65 项技术的前置、报价、进度和可用性保持一致', () => {
  const covered = new Set<string>()
  for (const speed of [1, 2, 3] as const)
    for (let i = 0; i < 24; i++) {
      const g = begin('metrics-' + i, speed),
        c = g.companies[0]
      c.science = 1000
      const late = { ...g, turn: 23 * speed }
      for (const id of g.available) {
        covered.add(id)
        const node = TECH[id]
        const info = techInfo(g, c, node)
        assert.deepEqual(techInfo(late, c, node), info)
        assert.equal(info.tests.length > 0, node.level >= 2, id)
        for (const r of info.tests) assert.ok(Number.isFinite(r.current) && r.goal > 0, id)
        for (const dep of [...node.requires, ...(BRIDGES[slotId(id)] || [])]) {
          assert.ok(TECH[key(g, dep)].level < node.level, id + ' 依赖 ' + dep)
        }
      }
    }
  assert.equal(covered.size, Object.keys(TECH).length)
  assert.deepEqual([...covered].sort(), Object.keys(READINGS).sort())
  for (const k of covered) {
    const article = READINGS[k]
    assert.ok(article.title && article.note)
    assert.equal(new URL(article.url).protocol, 'https:')
  }
})

test('同轮发布的能力立即计入。撤回发布后重新检查指标，退役保留训练记录', () => {
  const g = begin('AURORA3'),
    c = g.companies[0]
  c.techs = ['0.0', '0.1']
  c.science = 200
  const next = study(key(g, '0.2'))
  assert.match(preview(g, 0, [next]).error!, /指标/)
  const train: Action = { kind: 'launch', design: { ...template(g, c, 0), arch: 'cnn', data: [8, 0, 0, 0] } }
  const p = preview(g, 0, [train, next])
  assert.equal(p.error, undefined)
  const before = researchRecords(g, p.me)
  assert.ok(before.vision >= 45)
  assert.equal(before.compute, p.me.models[0].compute)
  assert.equal(researchRecords(g, c).vision, 0)
  const ended = resolve(
    g,
    g.companies.map((o) => (o.id ? [] : [train]))
  )
  const retired = preview(ended, 0, [{ kind: 'retire', sector: 0 }, next])
  assert.equal(retired.error, undefined)
  assert.equal(researchRecords(ended, retired.me).vision, before.vision)
  assert.equal(researchRecords(ended, retired.me).compute, before.compute)
  const lab = preview(g, 0, [{ kind: 'lab' }, next])
  assert.equal(lab.error, undefined)
  assert.equal(lab.me.models.length, 0)
})

test('图文对齐的两项能力都要过线，交叉前置和常规前置各自可用', () => {
  const g = begin(),
    c = g.companies[0]
  c.science = 1000
  const t = TECH['0.5']
  c.techs = t.requires.map((k) => key(g, k))
  const m = buildModel(g, c, template(g, c, 0))
  c.models = [m]
  m.stat[0] = 55
  m.stat[1] = 42
  const info = () => techInfo(g, c, t)
  assert.equal(info().qualified, false)
  m.stat[1] = 43
  const direct = info()
  assert.equal(direct.reason, '')
  c.techs = BRIDGES['0.5'].map((s) => key(g, s))
  const cross = info()
  assert.ok(cross.cross && !cross.reason && cross.cost > direct.cost)
  c.techs.pop()
  assert.ok(info().prior)
  m.stat[0] = 54
  assert.equal(info().qualified, false)
})

test('知识蒸馏可使用同行开放权重的高分模型，私有产品不计入。产业变革降低关联研究的成本', () => {
  const g = begin('basis'),
    [me, peer] = g.companies
  me.techs = ['3.0', key(g, '3.1')]
  me.science = 80
  const t = TECH['3.2']
  const m = buildModel(g, peer, template(g, peer, 1, 2, 0, 'private'))
  m.quality = 49
  peer.models = [m]
  assert.equal(techInfo(g, me, t).qualified, false)
  peer.opened = [{ ...m, license: 'open' }]
  const q = techInfo(g, me, t)
  assert.equal(q.reason, '')
  g.industry.waves.push({ id: 0, turn: 1, pioneer: 1, progress: 22, members: [], share: 0 })
  const early = techInfo(g, me, t)
  assert.ok(early.wave && early.cut > q.cut)
  assert.equal(techInfo(g, me, TECH['1.0']).wave, false)
})
test('卷积网络和并行训练支持工业视觉跨线研究，跳过的技术仍需另学', () => {
  const g = begin('AURORA4', 2),
    c = g.companies[0],
    id = key(g, '0.2')
  c.science = 80
  c.techs = ['0.0']
  const m = buildModel(g, c, { ...template(g, c, 0), arch: 'cnn', data: [7, 0, 0, 1] })
  c.models = [m]
  const q = techInfo(g, c, TECH[id])
  assert.ok(q.qualified && q.prior)
  const orders = [study('3.0'), study(id)]
  const p = preview(g, 0, orders)
  assert.equal(p.error, undefined)
  assert.ok(!p.me.techs.includes('0.1'))
  const earlier = preview(g, 0, [study('3.0')])
  assert.equal(techInfo(g, earlier.me, TECH[id]).cross, true)
  const invalid = g.companies.map((o) => (o.id ? [] : [study(id)]))
  assert.throws(() => resolve(g, invalid))
  assert.deepEqual(c.techs, ['0.0'])
})

test('计算研究允许扩建集群替代训练量，设施等级在三种节奏都能达到', () => {
  for (const speed of [1, 2, 3] as const) {
    const g = begin('lab-cap', speed),
      c = g.companies[0]
    c.techs = ['2.5']
    c.cluster = 1
    c.science = 120
    assert.equal(techInfo(g, c, TECH['2.6']).qualified, false)
    const prepared = preview(g, 0, [{ kind: 'expand' }, study('2.6')])
    assert.equal(prepared.error, undefined)
    assert.equal(prepared.me.cluster + 1, 3)
    for (const id of g.available)
      for (const step of techInfo(g, c, TECH[id]).tests) {
        const bounds: Partial<Record<typeof step.key, number>> = {
          lab: 5,
          cluster: 6,
          fields: 5,
          experts: 3,
          strongFields: 5,
          techs: 49,
        }
        const cap = bounds[step.key]
        if (cap) assert.ok(step.goal <= cap, id + ' / ' + step.key)
      }
  }
})

test('领域自适应按达标领域去重，旧版和不同领域能累计。顶尖单款也能独立达标', () => {
  const g = begin('multiform', 2),
    c = g.companies[0]
  const model = (sector: number, quality: number) => ({
    ...buildModel(g, c, template(g, c, sector)),
    quality,
  })
  c.techs = [key(g, '0.8')]
  c.science = 300
  c.models = [model(0, 78), model(3, 75), model(4, 74.9)]
  c.retired = [model(0, 85)]
  c.best = 85
  const info = () => techInfo(g, c, TECH['0.9'])
  assert.equal(researchRecords(g, c).strongFields, 2)
  assert.equal(info().qualified, false)
  c.retired.push(model(1, 75))
  assert.equal(info().reason, '')
  c.retired = []
  c.best = 96
  assert.equal(info().reason, '')
})

test('同轮其他公司发布的权重从结算后计入蒸馏，友好共享与普及均降低投入', () => {
  const g = begin('release-after-settlement', 2),
    [me, peer] = g.companies
  me.techs = ['3.0', key(g, '3.1')]
  me.science = 80
  const student = TECH['3.2']
  peer.techs = ['1.0']
  const design = template(g, peer, 1, 2, 0, 'open')
  assert.ok(buildModel(g, peer, design).quality >= 40)
  assert.equal(techInfo(g, me, student).qualified, false)
  const orders = g.companies.map((o): Action[] => (o.id === 1 ? [{ kind: 'launch', design }] : []))
  const next = resolve(g, orders),
    company = next.companies[0]
  assert.equal(techInfo(next, company, student).reason, '')
  const start = techInfo(next, company, TECH['1.0'])
  next.relations = [{ a: 0, b: 1, status: 'friend', until: 7 }]
  const shared = techInfo(next, company, TECH['1.0'])
  assert.ok(start.followers && start.diffusion > 0 && shared.partner === 1 && shared.cut > start.cut)
  assert.equal(techInfo(next, company, TECH['1.0'], 0.9).cut, 0.68)
})
test('路线对比按本局技术报价，跳过已有成果，按实际步骤计算交叉消耗', () => {
  const g = begin()
  const c = preview(g, 0, [study('0.0'), study('0.1')]).me
  const vision = studyPaths(g, c, TECH['0.5'])
  assert.deepEqual(
    vision.map((r) => [r.steps.length, r.cost]),
    [
      [5, 80],
      [6, 89],
    ]
  )
  const rag = studyPaths(g, c, TECH['4.4'])
  assert.deepEqual(
    rag.map((r) => [r.steps.length, r.cost]),
    [
      [8, 107],
      [7, 95],
    ]
  )
  assert.equal(rag[1].steps.at(-1)?.cross, true)
  const withTransformer = { ...c, techs: [...c.techs, '1.0', key(g, '1.1'), '1.2', '1.3'] }
  const routes = studyPaths(g, withTransformer, TECH['0.5'])
  assert.equal(routes[1].steps.length, 2)
  assert.equal(routes[1].steps[0].t.id, key(g, '0.2'))
  assert.equal(routes[1].steps[1].cost, 25)
  assert.equal(studyPaths(g, c, TECH['0.0']).length, 0)
  assert.deepEqual(c.techs, ['0.0', '0.1'])
  assert.deepEqual(g.companies[0].techs, [])
})

test('逐步复核路线，分支交汇处只消耗一次，并使用本局的备选技术和掌握数量', () => {
  for (const speed of [1, 2, 3] as const)
    for (const seed of ['AURORA4', 'WAVE', 'TIDE', 'AXIOM']) {
      const g = begin(seed, speed)
      const c = g.companies[0]
      for (const id of g.available) {
        const t = TECH[id]
        const paths = studyPaths(g, c, t, 0.09)
        assert.ok(paths.length >= 1)
        for (const path of paths) {
          const after = { ...c, techs: [...c.techs] }
          let spend = 0
          for (const step of path.steps) {
            const info = techInfo(g, after, step.t, 0.09)
            assert.equal(info.prior, undefined)
            assert.equal(info.learned, false)
            assert.equal(info.cross, step.cross)
            assert.equal(info.cost, step.cost)
            assert.equal(info.qualified, !step.missing.length)
            assert.ok(g.available.includes(step.t.id))
            spend += info.cost
            after.techs.push(step.t.id)
          }
          assert.equal(spend, path.cost)
          assert.equal(after.techs.at(-1), id)
        }
      }
    }
})
