import { useEffect, useState, type ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, ChartNoAxesCombined, RotateCcw, Sparkle, TriangleAlert } from 'lucide-react'
import { LICENSE, SECTORS } from '../game/catalog'
import { contribution, position, type MarketStory } from '../game/brief'
import { round } from '../game/math'
import { replayPrice } from '../game/economy'
import { inStudio } from '../game/traits'
import type { MarketReplay } from '../game/types'
import { mark, money, n1, signed, Brand } from './common'
import { useGame } from './game'
import { PriceRuler, ShareBar } from './MarketTools'
import { LaunchStage } from './LaunchStage'
import { play } from '../sound'

const rankText = (rank: number, tied: boolean) => (tied ? '并列' : '') + '第 ' + rank + ' 名'

function marketHeadline(x: MarketStory) {
  const sector = SECTORS[x.sale.sector].name
  if (!x.rival) return sector + ' · 仅你在售'
  if (x.tookLead) return sector + ' · 份额升至' + rankText(x.rank, x.tied)
  if (x.lostLead) return sector + ' · 份额降至' + rankText(x.rank, x.tied)
  return sector + ' · 份额' + rankText(x.rank, x.tied)
}

function competitorLine(x: MarketStory, turn: number) {
  const r = x.rival
  if (!r) return '其他参赛公司尚未进入该领域，客户也可以选择场外产品。'
  const entrants = x.board.filter((c) => c.owner !== x.sale.owner && !c.previous && c.model.released === turn)
  if (entrants.length)
    return '本轮新增 ' + entrants.length + ' 家竞争对手。' + r.name + ' 报价 ¥' + r.model.price + '，份额 ' + r.share + '%。'
  const gap = round(x.sale.share - r.share)
  const move =
    r.model.released === turn
      ? '同期发布了「' + r.model.name + '」（' + LICENSE[r.model.license].name + '），报价 ¥' + r.model.price
      : r.previous && r.previous[0] !== r.model.price
        ? '将报价从 ¥' + r.previous[0] + ' 调至 ¥' + r.model.price
        : '报价 ¥' + r.model.price
  return (
    r.name +
    ' ' +
    move +
    '，份额 ' +
    r.share +
    '%。' +
    (gap ? (gap > 0 ? '你领先 ' : '你落后 ') + Math.abs(gap) + ' 个百分点。' : '双方份额持平。')
  )
}

function priceImpact({ sale, model, prior }: MarketStory) {
  if (!sale.replay || !prior || prior[0] === model.price) return null
  const kept = replayPrice(sale.replay, sale.owner, prior[0])
  return (
    <p>
      按本轮市场复算，相比沿用 ¥{prior[0]}，调价至 ¥{model.price} 后用户数变化 {signed(sale.units - kept.units)}{' '}
      万，产品贡献变化 {signed(contribution(sale) - contribution(kept))}M。
    </p>
  )
}

function PremiereReadout({ story: x, motion }: { story: MarketStory; motion: boolean }) {
  const { model, sale } = x
  const champion = x.qualityRank === 1
  const gain = contribution(sale)
  const [progress, roll] = useState(motion ? 0 : 1)
  useEffect(() => {
    if (!motion) return
    let frame: number
    const start = performance.now()
    const tick = (now: number) => {
      const t = document.documentElement.dataset.motion === 'no' ? 1 : Math.min(1, Math.max(0, now - start) / 500)
      roll(1 - (1 - t) ** 3)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [motion])
  const current = (n: number) => motion ? round(n * progress) : n
  const banner = model.incident ? '发布事故' : x.record ? '刷新行业纪录' : x.prior ? '新版发布' : '新品发布'
  return (
    <div className="premiere-copy">
      <div className="premiere-title">
        <strong className={x.record && !model.incident ? 'record-stamp' : ''}>
          {model.incident ? <TriangleAlert size={15} /> : <Sparkle size={15} />}
          {x.record && !model.incident && 'NEW RECORD · '}{banner}
        </strong>
        <span>{LICENSE[model.license].name} · ¥{model.price}</span>
      </div>
      <div className="premiere-model">
        <h3>{model.name}</h3>
        {model.incident ? (
          <span className="premiere-stamp incident">事故预警</span>
        ) : champion && (
          <span className="premiere-stamp">全行业评测{x.qualityTie && '并列'}第 <b>1</b> 名</span>
        )}
      </div>
      <p>
        {x.quality !== model.quality ? '双档通用评测' : '通用评测'} <b>{current(x.quality)}</b>
        {(!champion || model.incident) && <span>全行业评测{rankText(x.qualityRank, x.qualityTie)}</span>}
      </p>
      <div className="premiere-stats">
        <div>
          <small>首轮用户</small>
          <b>{n1(current(sale.units))} 万</b>
          <small>{SECTORS[sale.sector].name}</small>
        </div>
        <div>
          <small>领域份额</small>
          <b>{n1(current(sale.share))}%</b>
          <small className="sector-rank">本领域份额{rankText(x.rank, x.tied)}</small>
        </div>
        <div>
          <small>产品收入</small>
          <b>{money(current(sale.revenue))}</b>
          <small>服务成本 {money(sale.service)}</small>
        </div>
        <div>
          <small>产品贡献</small>
          <b className={gain < 0 ? 'danger' : 'mint'}>{signed(current(gain))}M</b>
          <small>训练成本 {money(model.cost)}</small>
        </div>
      </div>
    </div>
  )
}

function Premiere({ story: x }: { story: MarketStory }) {
  const { prefs } = useGame()
  const [show, replay] = useState(0)
  const [media] = useState(() => matchMedia('(prefers-reduced-motion: reduce)'))
  const [reduced, reduce] = useState(media.matches)
  useEffect(() => {
    const changed = () => reduce(media.matches)
    media.addEventListener('change', changed)
    return () => media.removeEventListener('change', changed)
  }, [media])
  const motion = prefs.motion && !reduced && document.documentElement.dataset.motion !== 'no'
  const milestone = !!(x.record || x.model.incident || x.qualityRank === 1)
  return (
    <div className={'premiere' + (milestone ? ' milestone' : '')}
      style={mark(x.model.incident ? 'var(--danger)' : milestone ? 'var(--amber)' : 'var(--mint)')}>
      <LaunchStage key={show} sector={x.model.sector} />
      <PremiereReadout key={x.sale.id + show} story={x} motion={motion && milestone} />
      {motion && (
        <button className="replay-launch" aria-label="重播发布演出" title="重播发布演出"
          onClick={() => {
            replay(show + 1)
            play(x.model.incident ? 'warn' : 'premiere')
          }}>
          <RotateCcw size={15} /><span>重播演出</span>
        </button>
      )}
    </div>
  )
}

function ShareComparison({ story: x }: { story: MarketStory }) {
  const { sale, expected, prior } = x
  return (
    <div className="share-comparison">
      {expected !== undefined && (
        <div>
          <small>提交时预估</small>
          <b>{expected}%</b>
        </div>
      )}
      <div>
        <small>实际领域份额</small>
        <b className="mint">{sale.share}%</b>
      </div>
      {prior ? (
        <div>
          <small>比上轮</small>
          <b className={x.swing < 0 ? 'danger' : ''}>{signed(x.swing)} 个百分点</b>
        </div>
      ) : (
        <div>
          <small>本轮报价</small>
          <b>¥{x.model.price}</b>
        </div>
      )}
    </div>
  )
}

export function Spotlight({ story: x, open, children }: { story: MarketStory; open: () => void; children: ReactNode }) {
  const { g, original, lesson } = useGame()
  const turn = g.reports[original.id].turn
  const learning = lesson?.state === 'active'
  return (
    <section className={'spotlight' + (learning ? ' lesson-report' : '')} aria-label="领域战报">
      {x.launched && <Premiere story={x} />}
      <div className="story-body">
        <div className="spread">
          <h3>{marketHeadline(x)}</h3>
          <button className="link review-link" onClick={open}>
            {x.sale.replay ? (g.finish ? '查看报价回放' : '换个报价试试') : '查看领域'} <ArrowRight size={15} />
          </button>
        </div>
        {!x.launched && (
          <p>
            {x.model.name} · {x.sale.units} 万用户，扣除服务成本后，产品贡献为 {money(contribution(x.sale))}。
          </p>
        )}
        {x.model.incident && x.launched && <p className="danger">模型出现错误回答。你的公司失去 5 点声誉，各领域的品牌值降低 6 点。</p>}
        <ShareBar board={x.board} label={SECTORS[x.sale.sector].name + ' · 结算份额'} />
        <ShareComparison story={x} />
        <p>{competitorLine(x, turn)}</p>
        {priceImpact(x)}
        {learning && !g.finish && x.sale.replay && (
          <small>点「换个报价试试」，比较不同报价下的用户数和产品贡献。</small>
        )}
      </div>
      {children}
    </section>
  )
}

function PricingTrial({ story: x, frame, price, set }: {
  story: MarketStory; frame: MarketReplay; price: number; set: (value: number) => void
}) {
  const { g } = useGame()
  const { sale, model, rival, prior } = x
  const report = g.reports[sale.owner]
  const gross = round(report.profit + report.dividends)
  const result = replayPrice(frame, sale.owner, price)
  const { rank, tied } = position(result.board, result.share)
  const changed = price !== model.price
  const diff = round(contribution(result) - contribution(sale))
  const shareDelta = round(result.share - sale.share)
  const compare =
    rival && rival.model.price !== model.price
      ? { price: rival.model.price, label: '与 ' + rival.name + ' 同价' }
      : prior && prior[0] !== model.price
        ? { price: prior[0], label: '沿用上轮价格' }
        : { price: model.price > 3 ? model.price - 1 : 4, label: model.price > 3 ? '降 ¥1' : '涨 ¥1' }
  const board = result.board.slice().sort((a, b) => b.share - a.share)
  return (
    <div className="trial">
      <div className="trial-controls">
        <div className="spread">
          <b className="inline">
            <ChartNoAxesCombined size={17} /> 报价回放
          </b>
          <button className="link" disabled={!changed} onClick={() => set(model.price)}>
            还原 ¥{model.price}
          </button>
        </div>
        <PriceRuler sector={sale.sector} value={price} set={set} current={model.price} replay
          reference={frame.appeal.reference} premiumUntil={frame.appeal.premiumUntil} />
        <button className="minor compare-price" onClick={() => set(compare.price)}>
          {compare.label}　¥{compare.price}
        </button>
        <div className="trial-impact" aria-live="polite">
          <div>
            <span>领域份额</span>
            <b>{changed && shareDelta !== 0 && <span>{sale.share}% → </span>}{result.share}%</b>
            {changed && <em>{shareDelta ? signed(shareDelta) + ' 个百分点' : '不变'}</em>}
          </div>
          <div>
            <span>用户</span>
            <b>{changed && result.units !== sale.units && <span>{n1(sale.units)} → </span>}{n1(result.units)} 万</b>
            {changed && <em>{result.units !== sale.units ? signed(result.units - sale.units) + ' 万' : '不变'}</em>}
          </div>
          <div>
            <span>产品贡献</span>
            <b>{changed && diff !== 0 && <span>{money(contribution(sale))} → </span>}{money(contribution(result))}</b>
            {changed && <em>{diff ? signed(diff) + 'M' : '不变'}</em>}
          </div>
          <div>
            <span>分红前营业利润</span>
            <b className={gross + diff < 0 ? 'danger' : 'mint'}>
              {changed && diff !== 0 && <span>{money(gross)} → </span>}{money(gross + diff)}
            </b>
            {changed && <em>{diff ? signed(diff) + 'M' : '不变'}</em>}
          </div>
        </div>
      </div>
      <div className="trial-board">
        <div className="spread">
          <b>{changed ? '试算排名' : '实际排名'}</b>
          <span className="mint">{board.length > 1 ? '份额' + rankText(rank, tied) : '仅你在售'}</span>
        </div>
        <ShareBar board={board} label={changed ? '试算份额' : '成交份额'} />
        {board.map((item) => {
          const entry = x.board.find((row) => row.owner === item.owner)!
          const mine = entry.owner === sale.owner
          return (
            <div key={item.owner} className={'trial-company' + (mine ? ' mine' : '')}>
              <span>
                {entry.name}
                {mine ? ' · 你' : ''}
              </span>
              <small>¥{mine ? price : entry.model.price}</small>
              <b>{item.share}%</b>
              <i>
                <span style={{ transform: 'scaleX(' + item.share / 100 + ')' }} />
              </i>
            </div>
          )
        })}
        <small>未列出的份额由场外产品占有。</small>
      </div>
    </div>
  )
}

export function MarketRecap({ story: x, readOnly }: { story: MarketStory; readOnly: boolean }) {
  const { g, original, go, me, locked } = useGame()
  const { sale, prior, model } = x
  const [price, set] = useState(model.price)
  const current = me.models.find((m) => m.id === sale.id)
  const editable = sale.replay && current && !locked && !readOnly && !inStudio(g, current)
  const draft = editable && price !== model.price ? price : undefined
  return (
    <section className="recap">
      <div className="spread">
        <div className="inline">
          <Brand f={original.faction} size={33} />
          <div>
            <h3>{model.name}</h3>
            <small>
              {SECTORS[sale.sector].name} · {LICENSE[model.license].name} · 成交报价 ¥{model.price}
            </small>
          </div>
        </div>
        {!readOnly && (
          <button className="link" onClick={() => go('market', 'sales', sale.sector, draft)}>
            {editable ? '去市场定价' : '查看行情'} <ArrowUpRight size={15} />
          </button>
        )}
      </div>
      <ShareComparison story={x} />
      <p>{competitorLine(x, g.reports[original.id].turn)}</p>
      {prior && (
        <p>
          报价 ¥{prior[0]} → ¥{model.price}，产品贡献 {money(prior[2])} → {money(contribution(sale))}。
        </p>
      )}
      {sale.replay ? (
        <>
          <PricingTrial story={x} frame={sale.replay} price={price} set={set} />
          <small>
            试算沿用成交时的市场条件。产品贡献的变化计入分红前营业利润。
            {editable && '去市场按本轮行情重算，确认后加入计划。'}
          </small>
        </>
      ) : (
        <p className="note">这轮没有留存报价快照。{!readOnly && '下次结算后，可在此试算不同价格。'}</p>
      )}
    </section>
  )
}
