import { useMemo, useState } from 'react'
import { Check, ChevronDown, TriangleAlert } from 'lucide-react'
import { weightedAccuracy } from '../game/demand'
import { buildModel, forecast, projectReason } from '../game/economy'
import { reconcile } from '../game/programs'
import { review, sanctioned } from '../game/review'
import { firstDerivative } from '../game/traits'
import type { Company, Design, Match, Model } from '../game/types'
import { money, Tooltip } from './common'
import { useGame } from './game'

export function launchForecast(g: Match, me: Company, model: Model) {
  const models = [...me.models.filter((m) => m.sector !== model.sector), model]
  const company = { ...me, models }
  if (me.program) reconcile(company)
  const { sales, profit } = forecast(g, company)
  return { sale: sales.find((s) => s.sector === model.sector)!, profit, program: company.program }
}

export function BasePicker({ bases, design, share, select }: {
  bases: Model[]
  design: Design
  share: number
  select: (base?: string) => void
}) {
  const { g, me, fx, plan, orders } = useGame()
  // 保留手动选过的版本，来回对比时不用重新翻找。只有玩家选择才改动设计稿。
  const own = (base: Model) => base.owner === me.id
  const [picked, remember] = useState(() => ({
    self: bases.find((b) => own(b) && b.id === design.base)?.id,
    peer: bases.find((b) => !own(b) && b.id === design.base)?.id,
  }))
  const ranked = useMemo(() => {
    const options = bases.map((base) => {
      const model = buildModel(g, me, { ...design, base: base.id }, plan.used, fx)
      return { base, model, fit: weightedAccuracy(g, model.sector, model.stat) }
    })
    return options.sort((a, b) =>
      Number(a.model.cost > me.cash) - Number(b.model.cost > me.cash) ||
      b.fit - a.fit || a.model.cost - b.model.cost || b.model.quality - a.model.quality
    )
  }, [g, me, fx, plan.used, design, bases])
  const selected = ranked.find((r) => r.base.id === design.base)
  function choice(self: boolean) {
    if (selected && own(selected.base) === self) return selected
    const id = self ? picked.self : picked.peer
    return ranked.find((r) => r.base.id === id) ?? ranked.find((r) => own(r.base) === self)
  }
  const self = choice(true), peer = choice(false)
  const owner = peer && g.companies[peer.base.owner]
  // 只依据公开工程和上一轮验收数据。已在另一款新品上采用过，就不再提示补足条件。
  const pivotal = owner && !g.finish && owner.project.eco === 1 && !projectReason(g, owner, 'eco') &&
    !sanctioned(g, owner) && !review(g, owner, 'eco').met &&
    !orders.some((a) => a.kind === 'launch' && owner.opened.some((b) => b.id === a.design.base))
  const scratch = buildModel(g, me, { ...design, base: undefined }, plan.used, fx)
  const borrowed = selected && selected === peer
  const warn = borrowed && pivotal
  const bestSaving = scratch.compute - Math.min(scratch.compute, ...ranked.map((r) => r.model.compute))
  function name(base?: Model, compact = false) {
    if (!base) return '从零训练'
    if (own(base)) return '自有 · ' + base.name
    const company = g.companies[base.owner].name
    const prefix = compact ? company.split(' ')[0] : company
    return compact && base.name.startsWith(prefix) ? base.name : prefix + ' · ' + base.name
  }

  function tile(model: Model, base?: Model) {
    const active = design.base === base?.id
    // 只对实际展示的备选做完整市场预演，与右侧的发布预演共用同一口径。
    const estimate = active ? share : launchForecast(g, me, model).sale.share
    const label = name(base)
    const caution = base && !own(base) && pivotal
    return (
      <button key={base?.id ?? 'scratch'} type="button" className="base-option" data-base={base?.id ?? ''}
        aria-pressed={active} aria-label={label} title={label}
        aria-description={`训练成本 ${money(model.cost)}，训练算力 ${model.compute} 点，预计份额 ${estimate}%` +
          (caution ? '，可能帮助对方通过生态验收' : '')}
        onClick={() => select(base?.id)}>
        <span>
          {caution && !active && <TriangleAlert className="amber" size={14} />}
          <b>{name(base, true)}</b>
          {active && <Check size={15} />}
        </span>
        <small>
          <span className={model.cost > me.cash ? 'danger' : ''}>{money(model.cost)}</span>
          <span>预计份额 {estimate}%</span>
        </small>
      </button>
    )
  }
  return (
    <div className="studio-base" role="group" aria-label="基础模型">
      <div className="base-heading">
        <b>基础模型</b>
        <Tooltip title="衍生训练">
          {selected && <><b>{name(selected.base)}</b> · 原评测 {selected.base.quality}<br /></>}
          自有模型和同行模型分别优先展示预算内最符合客户需求的版本。份额按当前报价和公开竞品估算。
          <br />以已有模型为基础，所需算力减少 3 点（最低 1 点），基础训练成本降低 24%。新模型能继承基础模型的部分优势，个别能力也可能低于从零训练的结果。
          {selected && firstDerivative(g, me, selected.base.id) && <><br />你首次使用 Meta 的这个版本，所需算力再减 2 点，最低仍为 1 点。</>}
          {owner && <><br />如果你用 {owner.name} 的权重训练新模型，{owner.name} 会获得生态分和声誉，同行衍生次数也会增加 1 次。</>}
          {pivotal && <><br />对方已完成生态工程一期。如果对方本轮申请验收且近期未受有效谴责，你的这次训练就能帮对方满足近期衍生条件。</>}
        </Tooltip>
        <small aria-live="polite" className={warn ? 'amber' : ''}>
          {!bases.length && '从零训练'}
          {!selected && bestSaving > 0 && `使用基础模型最多省 ${bestSaving} 点算力`}
          {warn ? <><TriangleAlert size={14} />{owner.name} 可能因此通过生态验收</> : selected && <>
            省 {scratch.compute - selected.model.compute} 点算力
            {borrowed && owner && ` · ${owner.name} 的同行衍生次数 +1`}
          </>}
        </small>
        <label className="tool-catalog push" hidden={!bases.length}>
          全部 {bases.length}<ChevronDown size={14} />
          <select aria-label="基于已有模型" value={design.base ?? ''} onChange={(e) => {
            const base = bases.find((b) => b.id === e.target.value)
            if (base) remember({ ...picked, [own(base) ? 'self' : 'peer']: base.id })
            select(base?.id)
          }}>
            <option value="">从零训练</option>
            {ranked.map(({base, fit}) => (
              <option key={base.id} value={base.id}>
                {name(base)}{own(base) && base.retired != null ? '（旧版）' : ''} · 匹配 {fit} · 原评测 {base.quality}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!!bases.length && <div className="base-options">
        {tile(scratch)}
        {self && tile(self.model, self.base)}
        {peer && tile(peer.model, peer.base)}
      </div>}
    </div>
  )
}
