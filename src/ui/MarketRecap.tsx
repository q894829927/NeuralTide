import { useState } from 'react'
import { ArrowRight, ArrowUpRight, ChartNoAxesCombined, RotateCcw, TriangleAlert } from 'lucide-react'
import { COLORS, LICENSE, SECTORS } from '../game/catalog'
import { contribution, position, type MarketStory } from '../game/brief'
import { round } from '../game/math'
import { replayPrice } from '../game/economy'
import type { MarketReplay } from '../game/types'
import { mark, money, n1, signed, Brand } from './common'
import { useGame } from './game'
import { LaunchStage } from './LaunchStage'
import { play } from '../sound'

const rankText = (rank: number, tied: boolean) => (tied ? '并列' : '') + '第 ' + rank + ' 名'

function marketHeadline(x: MarketStory) {
  const sector = SECTORS[x.sale.sector].name
  if (!x.rival) return sector + ' · 仅你在售'
  if (x.tookLead) return '登顶' + sector + '市场'
  if (x.lostLead) return sector + ' · 失去领先'
  return sector + ' · ' + rankText(x.rank, x.tied)
}

function competitorLine(x: MarketStory, turn: number) {
  const r = x.rival
  if (!r) return '其他参赛公司尚未进入该领域，客户也可以选择场外产品。'
  const gap = round(x.sale.share - r.share)
  const move =
    r.model.released === turn
      ? '同期发布' + LICENSE[r.model.license].name + '产品「' + r.model.name + '」，报价 ¥' + r.model.price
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
      按本轮市场复算，相比沿用 ¥{prior[0]}，定价 ¥{model.price} 使用户数变化 {signed(sale.units - kept.units)}{' '}
      万， 产品贡献变化 {signed(contribution(sale) - contribution(kept))}M。
    </p>
  )
}

function Premiere({ story: x }: { story: MarketStory }) {
  const { prefs } = useGame()
  const [show, replay] = useState(0)
  const { model, sale } = x
  const banner = model.incident ? '发布事故' : x.record ? '刷新行业纪录' : x.prior ? '新版发布' : '新品发布'
  return (
    <div
      className="premiere"
      style={mark(model.incident ? 'var(--danger)' : x.record ? 'var(--amber)' : COLORS[model.sector])}
    >
      <LaunchStage key={show} sector={model.sector} />
      <div className="premiere-copy">
        <div className="premiere-title">
          {model.incident ? <TriangleAlert size={15} /> : <i />}
          {banner}
          <span>
            {LICENSE[model.license].name}　¥{model.price}
          </span>
        </div>
        <h3>{model.name}</h3>
        <p>
          {x.quality !== model.quality ? '双档通用评测' : '通用评测'} <b>{x.quality}</b> · 在售模型中
          {rankText(x.qualityRank, x.qualityTie)}
        </p>
        <div className="premiere-stats">
          <div>
            <small>首轮用户</small>
            <b>{n1(sale.units)} 万</b>
          </div>
          <div>
            <small>产品收入</small>
            <b>{money(sale.revenue)}</b>
          </div>
          <div>
            <small>扣除服务成本后</small>
            <b>{signed(contribution(sale))}M</b>
          </div>
        </div>
      </div>
      {prefs.motion && (
        <button
          className="replay-launch"
          aria-label="重播发布演出"
          title="重播发布演出"
          onClick={() => {
            replay(show + 1)
            play(model.incident ? 'warn' : 'premiere')
          }}
        >
          <RotateCcw size={16} />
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

export function Spotlight({ story: x, open }: { story: MarketStory; open: () => void }) {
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
            {x.sale.replay ? '换个报价试试' : '查看领域'} <ArrowRight size={15} />
          </button>
        </div>
        {!x.launched && (
          <p>
            {x.model.name} · {x.sale.units} 万用户，扣除服务成本后，产品贡献为 {money(contribution(x.sale))}。
          </p>
        )}
        {x.model.incident && x.launched && <p className="danger">模型出现错误回答，声誉 −5，全领域品牌 −6。</p>}
        <ShareComparison story={x} />
        <p>{competitorLine(x, turn)}</p>
        {priceImpact(x)}
        {learning && x.sale.replay && (
          <small>预估只参考提交前的公开竞品。试着改一次报价，看看能多争取多少用户。</small>
        )}
      </div>
    </section>
  )
}

function PricingTrial({ story: x, frame }: { story: MarketStory; frame: MarketReplay }) {
  const { sale, model, rival, prior } = x
  const [price, set] = useState(model.price)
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
        <div className="price-line">
          <strong>¥{price}</strong>
          <input
            type="range"
            aria-label="回放报价"
            min="3"
            max="28"
            value={price}
            onChange={(e) => set(+e.target.value)}
          />
        </div>
        <button className="minor compare-price" onClick={() => set(compare.price)}>
          {compare.label}　¥{compare.price}
        </button>
        <div className="trial-impact" aria-live="polite">
          <div>
            <span>领域份额</span>
            <b>{result.share}%</b>
            <em>{changed ? signed(shareDelta) + ' 个百分点' : '实际'}</em>
          </div>
          <div>
            <span>用户</span>
            <b>{n1(result.units)} 万</b>
            <em>{changed ? signed(result.units - sale.units) + ' 万' : '实际'}</em>
          </div>
          <div>
            <span>产品贡献</span>
            <b>{money(contribution(result))}</b>
            <em>{changed ? signed(diff) + 'M' : '实际'}</em>
          </div>
        </div>
      </div>
      <div className="trial-board">
        <div className="spread">
          <b>{changed ? '试算排名' : '实际排名'}</b>
          <span className="mint">{board.length > 1 ? '你 · ' + rankText(rank, tied) : '仅你在售'}</span>
        </div>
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

export function MarketRecap({ story: x }: { story: MarketStory }) {
  const { g, original, go, me } = useGame()
  const { sale, prior, model } = x
  const current = me.models.some((m) => m.sector === sale.sector)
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
        {!g.finish && (
          <button className="link" onClick={() => go('market', 'sales', sale.sector)}>
            {current ? '去市场定价' : '查看行情'} <ArrowUpRight size={15} />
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
          <PricingTrial story={x} frame={sale.replay} />
          <small>
            固定这次成交时的需求、对手和其他条件，只试算你这款产品的价格。产品贡献为收入减服务成本（含版本维护费）。回放不会改变结算或下轮计划。
          </small>
        </>
      ) : (
        <p className="note">这轮没有留存报价快照。下次结算后，可在此试算不同价格。</p>
      )}
    </section>
  )
}
