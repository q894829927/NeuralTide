import { BRIDGES, TECH, researchRecords, slotId, techInfo } from './research'
import type { Company, Match, Tech } from './types'

// 只在展开路线时生成。每条路径按依赖顺序排列，共同的前置技术只研究一次。
export function studyPaths(g: Match, c: Company, goal: Tech, discount = 0) {
  const bySlot = new Map(g.available.map((id) => [slotId(id), TECH[id]]))
  const learned = new Set(c.techs)
  const records = researchRecords(g, c)
  function expand(t: Tech): Tech[][] {
    if (learned.has(t.id)) return [[]]
    const bridge = BRIDGES[slotId(t.id)]
    const groups = bridge ? [t.requires, bridge] : [t.requires]
    return groups.flatMap((group) => {
      let paths: Tech[][] = [[]]
      for (const key of group) {
        const next = expand(bySlot.get(key)!)
        paths = paths.flatMap((p) => next.map((q) => [...new Set([...p, ...q])]))
      }
      return paths.map((p) => [...p, t])
    })
  }
  function quote(path: Tech[]) {
    const company = { ...c, techs: [...c.techs] }
    // 所有前置都在更低的阶数。先列早期的基础技术，避免将可做的研究排在后期目标后面。
    const steps = path
      .toSorted((a, b) => a.level - b.level)
      .map((t) => {
        const q = techInfo(g, company, t, discount, { ...records, techs: company.techs.length })
        company.techs.push(t.id)
        return { t, cost: q.cost, cross: q.cross, missing: q.qualified ? [] : q.tests.filter((x) => !x.met) }
      })
    return {
      steps,
      cross: steps.some((s) => s.cross),
      cost: steps.reduce((sum, s) => sum + s.cost, 0),
      pending: steps.filter((s) => s.missing.length).length,
    }
  }
  const choices = expand(goal).map(quote)
  const regular = choices[0]
  if (!regular.steps.length) return []
  // 交叉组合中优先选择步骤少的路线，再比较缺少的指标和本轮科研报价。
  const alternate = choices
    .filter((x) => x.cross)
    .sort((a, b) => a.steps.length - b.steps.length || a.pending - b.pending || a.cost - b.cost)[0]
  return alternate ? [regular, alternate] : [regular]
}
