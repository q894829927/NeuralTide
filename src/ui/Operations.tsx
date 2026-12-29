import { CLOUD_LIMIT, CLOUD_RATES, FREE_HOST_LIMIT, cloudScore, cloudRate, gridPressure, idleCompute } from '../game/cloud'
import { term } from '../text/terms'
import { PriceRuler, ShareBar } from './MarketTools'
import { discounts, tenderOutlook } from './tenders'
import { contribution } from '../game/brief'
import { AdvancedCenters, TalentMoves } from './Facilities'
import { PRICING, promotionPartner, quoteFor, ratedQuality, retainedShare, deviceRetention } from '../game/products'
import { knows } from '../game/research'
import { Certificate } from './Frontier'
import { Cities } from './Cities'
import { CITIES_OPEN, cityLimit } from '../game/cities'
import { useLayoutEffect, useState } from 'react'
import {
  ArrowRight,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  ChevronRight,
  Cloud,
  Cpu,
  Gavel,
  Handshake,
  Server,
  Users,
  Boxes,
} from 'lucide-react'
import { Act, Jump, useGame } from './game'
import {
  Head,
  Term,
  Tooltip,
  Section,
  mark,
  money,
  n1,
  signed,
  Numeric,
  Tabs,
  Field,
  sectorIcons,
  Empty,
  SectorName,
  Brand,
  Face,
  Scene,
  CompanyLabel,
  Trend,
} from './common'
import { Programs, Projects } from './Programs'
import { challengeFor, deliveryIncome, facingMeta, inStudio, industryModel, longText, PANGU_KEEP, panguProject, platformLoad, smallPartner, workflowLoad } from '../game/traits'
import { cloudClient, cloudServer, localDevice, PRIVATE_CLOUD_LOAD, PROJECT_BONUS, RESEARCH_MATCH, serviceLoad, SWARM_COST, swarmReason, swarmUsed } from '../game/pivots'
import { availableProgram, programTitle, openRewards, communityJobs, fitProject, developerApi, apiAdoptions, ecosystemCoverage, ecosystemUsers, proposal, apiDayBonus, API_DAY_RULE } from '../game/programs'
import { Equipment } from './Equipment'
import { Diplomacy } from './Diplomacy'
import { installed, cardUpkeep, cardInquiries, dataPower, DATA_SAVING } from '../game/gpu'
import { canRenewPact, estranged, friendly, pactBetween } from '../game/relations'
import { FACTIONS, TALENTS, LICENSE, STATS, COLORS, SECTORS, PACTS } from '../game/catalog'
import { TENURE, LEASE, TENDER_RATE, tenderScore, activePacts, MEETUP_SAVING, METRIC, meetupCost } from '../game/plan'
import { ARCH, operatingFee, priceRate, serviceRate, forecast, SCALE, customerMatch, flagshipPrice, flagshipOffer } from '../game/economy'
import { customers } from '../game/demand'
import { phaseInfo } from '../game/industry'
import { range, round, sum } from '../game/math'
import { turnLabel } from '../game/history'
import type { Model, PactKind, Tender, Company, Sale, Pricing } from '../game/types'

function Auction({ idx }: { idx?: number }) {
  const { g, plan } = useGame()
  const floor = idx === undefined ? g.env.floor : TALENTS[idx].base
  const [amount, change] = useState(floor + 2)
  const bid = idx === undefined ? 'compute' : 'talent'
  const pending = plan.rows.find((r) => r.action.kind === 'bid' && r.action.which === bid)
  if (pending)
    return (
      <div className="auction-bid muted">
        已提交{bid === 'compute' ? '算力' : '人才'}竞价 <span>{money(-pending.cash)}</span>
      </div>
    )
  return (
    <div className="auction-bid">
      <div>
        <small>起价 {floor}M</small>
        <Numeric label="竞拍价" value={amount} min={floor} max={60} set={change} />
      </div>
      <Act a={{ kind: 'bid', which: bid, target: idx ?? 0, amount }} primary>
        {bid === 'compute' ? '竞拍' : '竞聘'} {amount}M
      </Act>
    </div>
  )
}
function CloudExchange({ left, cap, blocked }: { left: number; cap: number; blocked: string }) {
  const { g, me, plan, orders, undo, locked } = useGame()
  const contract = g.env.infrastructure
  const last = g.industry.grid.at(-1)
  const [size, setSize] = useState(CLOUD_LIMIT)
  const [rate, choose] = useState<60 | 75 | 90>(75)
  const units = Math.min(cap, size),
    price = cloudRate(g, rate)
  const current = orders.find((x) => x.kind === 'host')
  return (
    <>
      <div className="resource-summary panel">
        <Scene id={1} />
        <div className="stack tight">
          <div className="spread">
            <h3>同行算力交易</h3>
            <strong className="mint display">
              {g.env.spot}M <small>{term('spotPrice')} / 点</small>
            </strong>
          </div>
          <div className="flow compute-available">
            <b>可训练 {left} 点</b>
            <b>{current ? '已挂牌 ' + current.units : '自有可挂牌 ' + cap} 点</b>
            <Tooltip title="算力挂牌与补租" label="交易规则">
              <b>出租</b>　每轮最多挂牌 {CLOUD_LIMIT} 点自有闲置算力。挂牌后，本轮不能补租、短租或回售集群。即使没有成交，也不退还行动点。
              <br />每租出 1 点算力，你获得 {cloudScore(me, 1)} 点商业分，每轮最多 {cloudScore(me, CLOUD_LIMIT)} 点。电费按成交额的 20% 收取。
              <br /><b>补租</b>　训练算力不足时，系统按{term('spotPrice')}预留资金，优先向报价低的同行补租。同价时抽签，差价退给买家。
              <br />先满足同行补租，再按报价从低到高满足外部采购。多位买家轮流分配算力，未成交的额度到期作废。
            </Tooltip>
          </div>
          <div className="flow fine">
            <span>本轮补租 {plan.overflow} 点</span>
            <span>历次供货 {me.hosted} 点</span>
            <span>供需调价 {signed(Math.round((gridPressure(g) - 1) * 100))}%</span>
          </div>
        </div>
      </div>
      <div className="note spread">
        <div>
          <h4 className="amber">
            {contract.units ? contract.client + ' · 采购 ' + contract.units + ' 点' : '外部采购 0 点 · 仅限同行补租'}
          </h4>
        </div>
        {!!contract.units && <span className="pill">上限　租价 {contract.ceiling}%</span>}
      </div>
      <div className="cols two">
        <section className="panel stack">
          <div className="spread">
            <h3>挂牌出售闲置算力</h3>
            <em className="pill">本轮有效</em>
          </div>
          {me.faction === 6 && (me.openCount > 0 || me.models.some((m) => m.license === 'private')) && (
            <small className="mint">专属订单 {me.deployment || 0} 点{me.deployment ? ' · 报价不超过租价的 75% 时优先成交' : ''}{' '}
              <Tooltip title="阿里巴巴专属订单">社区采用你的开源模型，或同行用它训练新模型，你就能在下轮获得专属订单。报价不超过{term('spotPrice')}的 75% 时可优先成交。挂牌超过 {FREE_HOST_LIMIT} 点需 1 点行动。</Tooltip>
            </small>
          )}
          {current ? (
            <div className="note stack">
              <h4>
                {current.units} 点已预留 · 租价 {current.rate}%
              </h4>
              {!locked && (
                <button className="subtle" onClick={() => undo(orders.indexOf(current))}>
                  撤回挂牌
                </button>
              )}
            </div>
          ) : !cap ? (
            <div className="note stack tight">
              <p>{blocked || (left ? '剩余额度可用于训练，自有算力已用完。' : '本轮已无闲置算力。')}</p>
              <Jump to="resources" tab="compute">查看算力明细</Jump>
            </div>
          ) : (
            <>
              <div className="spread">
                <span>挂牌量 · 上限 {cap}</span>
                <Numeric min={1} max={cap} set={setSize} value={units} label="挂牌量" />
              </div>
              <div className="segments cloud-rates">
                {CLOUD_RATES.map((p) => (
                  <button key={p} className={rate === p ? 'on' : ''} onClick={() => choose(p)}>
                    租价 {p}%
                  </button>
                ))}
              </div>
              <div className="inset stack tight">
                <div className="spread">
                  <span>买家单价</span>
                  <b>{money(price.price)}</b>
                </div>
                <div className="spread">
                  <span>扣除电费 · 每点收入</span>
                  <b>{money(price.net)}</b>
                </div>
                <div className="spread">
                  <span>全部售出可获</span>
                  <strong className="mint">{money(round(price.net * units))}</strong>
                </div>
              </div>
              {contract.units > 0 && contract.ceiling < rate && (
                <small className="amber">报价高于外部订单限价，仅可向同行出租。</small>
              )}
              {me.faction === 3 && me.pivot === 1 && <small className="mint">
                {me.cloudRenewal === g.turn && me.cards?.some(card => card.brand !== 'ascend') ?
                  '上轮实际出租至少 6 点，已装 NVIDIA 卡，本轮挂牌免行动。' :
                  '同轮将库存转为自用并挂牌出租算力，只需 1 点行动。'}每轮最多省 1 点。
              </small>}
              <Act primary a={{ kind: 'host', units, rate }}>
                挂牌出售 {units} 点算力
              </Act>
            </>
          )}
        </section>
        <section className="panel stack">
          <h3>全行业供需 <Tooltip title="供需与价格">上轮供需影响本轮设备价格和{term('spotPrice')}。供不应求时最多上涨 24%，供过于求时最多下降 16%。资本周期和行业快讯也会影响最终价格。</Tooltip></h3>
          {last ? (
            <>
              <div className="cols three">
                {[
                  ['总需求', last.demand],
                  ['挂牌供给', last.offered],
                  ['实际成交', last.filled],
                ].map(([k, v]) => (
                  <div className="inset" key={k}>
                    <small>{k}</small>
                    <h3>{v} 点</h3>
                  </div>
                ))}
              </div>
              <div className="fine">
                上轮成交 · 同行 {last.peer} 点 · 外部 {last.filled - last.peer} 点
              </div>
              <div className="spread">
                <span>最近一期均价</span>
                <b>{last.price ? money(last.price) : '未成交'}</b>
              </div>
              <Trend
                rows={[
                  { name: '挂牌', values: g.industry.grid.map((x) => x.offered), color: '#55d6c5' },
                  { name: '需求', values: g.industry.grid.map((x) => x.demand), color: '#ff9470' },
                ]}
                labels={g.industry.grid.map((_, i) => turnLabel(g, i))}
                zero
              />
            </>
          ) : (
            <p>首轮结算后显示历史补租量、挂牌量与成交价。</p>
          )}
        </section>
      </div>
    </>
  )
}
export function Resources() {
  const { g, me, fx, plan, view, go, open, orders, invites } = useGame()
  const inquiries = cardInquiries(g, me, orders)
  const tab =
      view.tab === 'cards'
        ? 'cards'
        : view.tab === 'team'
          ? 'team'
          : view.tab === 'cloud'
            ? 'cloud'
            : 'compute',
    left = Math.max(0, fx.supply - plan.used)
  const current = orders.find((o) => o.kind === 'host')
  const blocked = plan.overflow ? '本轮已补租，不能同时挂牌。'
    : orders.some((o) => o.kind === 'lease') ? '本轮已短租，不能同时挂牌。' : ''
  const cap = blocked || current ? 0 : idleCompute(me, plan.used, fx.supply)
  const built = 7 + 4 * me.cluster
  const rented = sum(me.leased.map((x) => x.units))
  const extra = fx.supply + fx.reserved - built - dataPower(me) - installed(me) - rented
  return (
    <div className="page">
      <Head
        name={tab === 'team' ? '人才学院' : '算力中心'}
        en="RESOURCES"
        icon={tab === 'team' ? Users : Cpu}
      >
        <Tabs
          items={[
            ['compute', '算力集群'],
            ['team', '人才市场', g.env.talent.length],
            ['cloud', '算力交易'],
            ['cards', '显卡市场', Number(invites.reserved.length > 0)],
          ]}
          value={tab}
          set={(k) => go('resources', k)}
        />
      </Head>
      {tab === 'cards' ? (
        <Equipment key={view.index ?? -1} inquiries={inquiries} />
      ) : tab === 'cloud' ? (
        <CloudExchange left={left} cap={cap} blocked={blocked} />
      ) : tab === 'compute' ? (
        <>
          <div className="resource-summary panel">
            <Scene id={1} />
            <div className="stack tight">
              <div className="spread compute-available">
                <h3>自建集群 {me.cluster + 1} 级</h3>
                <b>可训练 {left} / {fx.supply} 点</b>
                <button className="link" onClick={() => go('resources', 'cloud')}>
                  {current ? '已挂牌 ' + current.units : '自有可挂牌 ' + cap} 点 <ArrowRight size={14} />
                </button>
              </div>
              <div className="server-blips">
                {range(fx.supply).map((_, i) => (
                  <i key={i} className={i >= left ? 'spent' : ''} />
                ))}
              </div>
              <div className="flow fine">
                <span>自建 {built}</span>
                {me.capacityInvestment === 'dataCenter' && (
                  <span className="mint">共建数据中心 +{dataPower(me)} · 单位服务成本 −{DATA_SAVING}%</span>
                )}
                {rented > 0 && <span>租约 {rented}</span>}
                {!!me.cards?.length && (
                  <span>
                    显卡 +{installed(me)} · 维护 {cardUpkeep(me)}M
                  </span>
                )}
                {extra !== 0 && <span>其他加成 {extra}</span>}
                <span><Term id="serviceReserve" /> {fx.reserved ? '−' + fx.reserved : 0}</span>
                {plan.used > 0 && <span>{current ? '已用及挂牌' : swarmUsed(plan.rows) ? '训练与协作' : '训练已用'} {plan.used}</span>}
              </div>
              <p>
                {!!platformLoad(me) && <b className="mint"><Term id="modelHosting" />预留 {platformLoad(me)} 点　</b>}
                {!!serviceLoad(me) && <b className="mint">{me.program?.endpoint ? '高级托管' : '端云协同'}预留 {serviceLoad(me)} 点　</b>}
                {!!workflowLoad(me) && <b className="mint"><Term id="proWorkflow" />预留 {workflowLoad(me)} 点　</b>}
                {current ? '已挂牌，本轮不能补租' : '超额自动补租'} · {term('spotPrice')} <b className="amber">{g.env.spot}M / 点</b>
                {me.cluster > 0 && <> · 集群维护 {me.cluster * 2}M / 轮</>}
                {!!inquiries.length && (
                  <button className="link" onClick={() => go('resources', 'cards', me.id)}>
                    {inquiries.length} 家同行询价显卡 <ArrowRight size={14} />
                  </button>
                )}
              </p>
            </div>
          </div>
          <AdvancedCenters />
          <div className="cols three resource-cards">
            <Section
              title={
                <>
                  <Server />
                  永久扩建
                </>
              }
              extra={<strong className="mint">+4 点算力</strong>}
            >
              <p>维护 +2M / 轮 · 设备价格 {Math.round(g.env.hardware * 100)}%{' '}
                <Tooltip title="永久扩建费用">每次扩建永久增加 4 点算力，每轮多付 2M 维护费。设备价格以基准价为 100%。</Tooltip>
              </p>
              <div className="stack tight">
                <Act a={{ kind: 'expand' }} primary>
                  扩建 {fx.expand}M
                </Act>
                {me.faction === 12 && me.cluster < 5 && (
                  <Act a={{kind:'reserveCluster'}} small>预订扩建 {fx.reservePrice}M · 下轮交付</Act>
                )}
                {me.cluster > 0 && (
                  <Act a={{ kind: 'sellCluster' }} small>
                    回售一组 +{Math.round((19 + (me.cluster - 1) * 8) * 0.52)}M
                  </Act>
                )}
              </div>
            </Section>
            <Section
              title={
                <>
                  <Cloud />
                  临时增配
                </>
              }
              extra={<strong className="mint">+6 点算力</strong>}
            >
              <p>仅限本轮 <Tooltip title="临时算力租金">短租 6 点算力的费用相当于按当前租价补租 4 点算力。</Tooltip></p>
              <Act a={{ kind: 'lease' }}>短租 {Math.round(4 * g.env.spot)}M</Act>
            </Section>
            <Section
              title={
                <>
                  <Gavel />
                  算力竞拍
                </>
              }
              extra={<strong className="mint">+{g.env.lot} 点算力</strong>}
            >
              <p>下轮起 · {LEASE} 轮 <Tooltip title="算力竞拍">各家公司秘密出价。若未拍到，你会收回全部出价并获得 2 点科研。</Tooltip></p>
              <Auction key={g.turn} />
            </Section>
          </div>
          <div className="cols two">
            <Section title="已签租约">
              {me.leased.length ? (
                me.leased.map((x, i) => (
                  <div className="spread rule" key={i}>
                    <b>+ {x.units} 点算力</b>
                    <span className="muted">余 {x.end - g.turn} 轮</span>
                  </div>
                ))
              ) : (
                <p className="fine">暂无临时租约</p>
              )}
            </Section>
            <Section
              title="资本市场"
              extra={<span style={{ color: phaseInfo(g).color }}>{phaseInfo(g).name}</span>}
            >
              <p>{phaseInfo(g).desc}</p>
              <button className="link" onClick={() => open('finance')}>
                查看资金与融资 <ArrowRight size={15} />
              </button>
            </Section>
          </div>
        </>
      ) : (
        <>
          <div className="panel resource-summary team-head">
            <Scene id={2} />
            <div className="stack tight">
              <div className="spread">
                <h3>核心团队　{me.team.length} / 3</h3>
                <strong className="amber">薪资 {fx.salary}M / 轮</strong>
              </div>
              <p>
                每轮限 1 人 · 下轮起签约 {TENURE} 轮{' '}
                <Tooltip title="公开竞聘规则">出价与{term('bidBonus')}之和最高的公司赢得合约。若你落选，将收回全部签约金并获得 2 点科研。</Tooltip>
              </p>
              <div className="flow">
                {me.team.map((x) => (
                  <span key={x.talent} className="inline">
                    <Face id={x.talent} size={32} />
                    <b>{TALENTS[x.talent].name}</b>
                    <small>余 {x.end - g.turn} 轮{x.renewed && ' · 已续约'}</small>
                  </span>
                ))}
                <span className="pill">{term('bidBonus')} +{fx.bid}</span>
              </div>
            </div>
          </div>
          <div className="spread">
            <h3>本期候选人</h3>
            <small>所有公司共享候选池 · 本轮结束后刷新</small>
          </div>
          {g.env.talent.length ? (
            <div className={'cols ' + (g.env.talent.length === 3 ? 'three' : 'two') + ' talent-cards'}>
              {g.env.talent.map((i) => {
                const t = TALENTS[i]
                return (
                  <section key={i} className="panel stack">
                    <div className="feature-title">
                      <Face id={i} size={66} />
                      <div>
                        <h3>{t.name}</h3>
                        <small>{t.job}</small>
                      </div>
                    </div>
                    <p>{t.text}</p>
                    <div className="spread">
                      <span className="muted">在职薪资</span>
                      <b>{t.salary}M / 轮</b>
                    </div>
                    <Auction idx={i} />
                  </section>
                )
              })}
            </div>
          ) : (
            <Empty title="人才池暂时为空" detail="目前所有候选人都在任职，合约到期后会重新进入市场。" />
          )}
          <TalentMoves />
          {me.team.length > 0 && (
            <Section title="在职专家">
              {me.team.map((x) => (
                <div className="row-list" key={x.talent}>
                  <Face id={x.talent} size={42} />
                  <b>{TALENTS[x.talent].name}</b>
                  <p>{TALENTS[x.talent].text}</p>
                  <span>{TALENTS[x.talent].salary}M / 轮</span>
                  <small>余 {x.end - g.turn} 轮{x.renewed && ' · 已续约'}</small>
                </div>
              ))}
            </Section>
          )}
        </>
      )}
    </div>
  )
}

function SectorHistory({ sector }: { sector: number }) {
  const { g, me, go } = useGame()
  const [metric, set] = useState<'price' | 'share' | 'contribution'>('price')
  const idx = metric === 'price' ? 0 : metric === 'share' ? 1 : 2
  const rows = g.companies
    .filter((c) => c.history.some((x) => !!x.sectors[sector]))
    .map((c) => ({
      name: c.name + (c.id === me.id ? ' · 你' : ''),
      player: c.id === me.id,
      color: FACTIONS[c.faction].color,
      values: c.history.map((x) => x.sectors[sector]?.[idx] ?? null),
    }))
  const now = me.history.at(-1)?.sectors[sector],
    then = me.history.at(-2)?.sectors[sector]
  const moves = g.companies
    .filter((c) => c.id !== me.id)
    .flatMap((c) => {
      const recent = c.history.at(-1)?.sectors[sector],
        old = c.history.at(-2)?.sectors[sector]
      if (!recent && !old) return []
      const quote = !recent
        ? '退出市场'
        : !old
          ? '进入市场 · ¥' + recent[0]
          : recent[0] !== old[0]
            ? (recent[0] > old[0] ? '涨价' : '降价') + ' ¥' + old[0] + ' → ' + recent[0]
            : ''
      return quote ? [{ quote, c, change: round((recent?.[1] || 0) - (old?.[1] || 0)) }] : []
    })
  return (
    <section className="panel stack sector-history">
      <div className="spread chart-tabs">
        <h3 className="inline">
          <SectorName i={sector} short /> · 历史行情
          <Tooltip title="行情数据口径">
            {metric === 'contribution'
              ? `${term('contribution')}为收入减去${term('serviceCost')}（含版本维护费），尚未扣除训练支出、工资和${term('upkeep')}。`
              : metric === 'share'
                ? '各公司在该领域的用户占比，余下的客户由场外产品服务。'
                : '每轮同时公布报价。将指针移到折线查看历史数据。'}
            空白表示该轮未营业。
          </Tooltip>
        </h3>
        <Tabs
          value={metric}
          set={set}
          items={[
            ['price', '报价 ¥'],
            ['share', '份额 %'],
            ['contribution', '贡献 M'],
          ]}
        />
      </div>
      {rows.length ? (
        <Trend rows={rows} labels={me.history.map((_, i) => turnLabel(g, i))} zero />
      ) : (
        <p>首次成交后记录各家公司的实际报价和份额。</p>
      )}
      {now && then && (
        <div className="flow fine">
          最近 2 轮　报价 {signed(now[0] - then[0])}　份额 {signed(round(now[1] - then[1]))} 个百分点　贡献{' '}
          {signed(round(now[2] - then[2]))}M
        </div>
      )}
      {!!moves.length && (
        <div className="stack tight">
          {moves.map(({ c, quote, change }) => (
            <button key={c.id} className="spread receipt" onClick={() => go('victory', 'intel', c.id)}>
              <CompanyLabel c={c} size={23} />
              <b>{quote}</b>
              <span>
                {signed(change)} 个百分点 <ChevronRight size={13} />
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
function PricingPolicy({ m }: { m: Model }) {
  const { g, me, fx, orders, can, submit, undo, original, locked } = useGame()
  const policy = m.pricing || 'manual'
  const pending = orders.findIndex((o) => o.kind === 'pricing' && o.sector === m.sector)
  const initial = original.models.find((x) => x.id === m.id)?.pricing ?? 'manual'
  const revert = (k: Pricing) => pending >= 0 && k === initial
  const switchRoute = orders.findIndex((o) => o.kind === 'routing' && o.sector === m.sector)
  const manual = orders.some((a) => a.kind === 'price' && a.sector === m.sector)
  const keep = round(retainedShare(g, me, m) * 100)
  const dual = m.dual ?? false
  const studio = me.faction === 24 && m.sector === 2 && m.license === 'api'
  return (
    <div className="price-settings">
      <Field
        label={term('autoPricing')}
        value={policy}
        disabled={locked}
        options={(Object.keys(PRICING) as Pricing[]).filter(k => k !== 'studio' || studio).map((k) => [
          k,
          PRICING[k] + (k === 'manual' ? '' : ' · ¥' + quoteFor(g, me, m, fx, k)),
          k !== policy && !revert(k) && !!can({ kind: 'pricing', policy: k, sector: m.sector }),
        ])}
        set={(k) => (revert(k) ? undo(pending) : submit({ kind: 'pricing', policy: k, sector: m.sector }))}
      />
      <div className="policy-note">
        <Tooltip title="自动定价规则" label={keep > 0 ? '续约保留 ' + keep + '%' : '定价规则'}>
          参考上轮报价与成本，最高 ¥28。自动定价会避让友好伙伴，跌破对方报价时每轮最多降 ¥1。
          手动报价只覆盖当轮。
          {!!deviceRetention(original, m) && '同领域微型或端侧商业 API 额外留住上轮 10% 的客户。私密云支持时改为 15%，两者不叠加。'}
        </Tooltip>
      </div>
      {studio && <small className={inStudio(g,m) ? 'mint' : ''}>
        {inStudio(g,m) ? '锁价剩余 ' + (m.lockedUntil! - g.turn) + ' 轮' : '专业制作锁价 2 轮'} · 超出参考价的部分扣分减半{' '}
        <Tooltip title="锁价与报价">先确定报价，再选专业制作。锁价期间，高于参考价的部分对市场吸引力的影响减半。</Tooltip>
        <br />锁价期间不能换代、下架或开启免费体验。
      </small>}
      {m.provider !== undefined && <small>托管自 {g.companies[m.provider].name} · 原作者分成 20% <Tooltip title="托管分成">显示的收入已扣除原作者分成。</Tooltip></small>}
      {m.benchmark && <small className="mint">盘古标杆 · {m.benchmark}　{!m.certified?'通过认证后恢复标杆权益':m.caseBidTurn===g.turn?'本轮带案例投标，按常规比例续约':'额外保留上轮 '+PANGU_KEEP*100+'% 的客户'}</small>}
      {!!fx.industrySaving && industryModel(m) && <small className="mint">昇腾行业适配 · 单位服务成本再降 {fx.industrySaving*100}%</small>}
      {m.size > 0 && m.provider === undefined &&
        (knows(me, '3.2') ? (
          <div className="inset stack tight routing-choice">
            <div className="spread">
              <b>{dual ? '蒸馏双档' : '标准单档'}</b>
              <span>通用评测 {ratedQuality(m)}</span>
            </div>
            <Tooltip title="蒸馏双档" label="成本 −30%">
              让小模型处理简单任务，按量服务成本降低 30%，通用评测和客户匹配各降低 {m.compact || (m.size === 1 && smallPartner(me)) ? 1 : 3} 分。
            </Tooltip>
            {switchRoute >= 0 ? (
              <button className="minor" disabled={locked} onClick={() => undo(switchRoute)}>
                撤销服务调整
              </button>
            ) : (
              <Act small a={{ kind: 'routing', sector: m.sector, dual: !dual }}>
                {dual ? '恢复标准单档' : '启用蒸馏双档'}
              </Act>
            )}
          </div>
        ) : (
          <small className="route-unlock">研究知识蒸馏解锁双档</small>
        ))}
      {manual && policy !== 'manual' && <small className="manual-override amber">本轮手动，下轮恢复自动</small>}
    </div>
  )
}
function PriceEditor({ m, rival }: { m: Model; rival?: { c: Company; m: Model } }) {
  const { g, me, fx, submit, can, lesson, teach, orders, original, view, setView } = useGame()
  const [edited, set] = useState(m.price)
  const practicing =
    lesson?.state === 'active' &&
    !g.finish &&
    lesson.keptPrice !== m.id &&
    original.sales.some((s) => s.id === m.id) &&
    !orders.some((a) => a.kind === 'price' && a.sector === m.sector)
  // 教学与调价器共享当前试算价。普通对局仅在进入市场时接收一次回放报价。
  const tested = view.quote !== undefined
  const val = practicing ? view.quote ?? m.price : edited
  useLayoutEffect(() => {
    if (practicing || view.quote === undefined) return
    set(view.quote)
    setView({ ...view, quote: undefined })
  }, [view, setView, practicing])
  const competition = challengeFor(g,m.sector)
  const affected = facingMeta(g,m) && val > SECTORS[m.sector].price
  const baseline = fx.sales.find((s) => s.id === m.id)!
  const changePrice = (v: number) => practicing ? setView({ ...view, quote: v }) : set(v)
  const copy = { ...m, price: val }
  const changed = !g.finish && val !== m.price
  const pred = changed ? forecast(g, { ...me, models: me.models.map((o) => (o.id === m.id ? copy : o)) }) : fx
  const sale = pred.sales.find((s) => s.id === m.id)!
  const gain = contribution(sale)
  const initial = contribution(baseline)
  const shareDelta = round(sale.share - baseline.share),
    delta = round(gain - initial),
    invalid = can({ kind: 'price', sector: m.sector, value: val })
  return (
    <section className="price-editor panel stack">
      <div className="spread">
        <div>
          <div className="flow tight">
            <small>{LICENSE[m.license].name} · {ARCH.find((a) => a.id === m.arch)?.name}</small>
            {developerApi(m) && <span className={m.apiAdoptions ? 'pill mint' : 'pill'}>{m.apiAdoptions ? '已接入' : '未接入'}</span>}
            <Tooltip title="开放权重" label="开源规则">
              开放后，客户可下载模型权重，你仍可按报价的 62% 收取普通托管费。即使下架产品，也无法收回已开放的权重。
            </Tooltip>
          </div>
          <h3>{m.name}</h3>
        </div>
        <strong className="display">¥{val}</strong>
      </div>
      <PriceRuler sector={m.sector} current={m.price} value={val} set={changePrice}
        premiumUntil={g.finish ? baseline.replay?.appeal.premiumUntil : flagshipPrice(g, m)} />
      <div className="flow quote-guide">
        <span className="fine">参考 ¥{customers(g)[m.sector].price}</span>
        {rival && rival.m.price !== m.price && rival.m.price !== val && !g.finish && (
          <button className="link" onClick={() => changePrice(rival.m.price)}>
            试试 {rival.c.name} 的报价 ¥{rival.m.price}
          </button>
        )}
        <button className="link push" disabled={val === m.price} onClick={() => changePrice(m.price)}>恢复报价</button>
      </div>
      <div className="cols two price-impact" aria-live="polite">
        <div className="inset">
          <small>{g.finish ? '末轮领域份额' : '本轮预计领域份额'}</small>
          <h3 className={sale.share < baseline.share ? 'danger' : 'mint'}>
            {shareDelta !== 0 && <span>{baseline.share}% → </span>}{sale.share}%
          </h3>
          {!g.finish && <small>{shareDelta !== 0 && signed(shareDelta) + ' 个百分点 · '}{sale.units} 万用户</small>}
        </div>
        <div className="inset">
          <small>{g.finish ? '末轮' : '预计'}<Term id="contribution" /></small>
          <h3 className={gain < 0 || delta < 0 ? 'danger' : 'mint'}>
            {delta !== 0 && <span>{money(initial)} → </span>}{money(gain)}
          </h3>
          {delta !== 0 && <small>{signed(delta)}M</small>}
        </div>
      </div>
      <div className="flow quote-costs fine">
        <span>单位净收入 / 成本　<b>¥{n1(priceRate(copy, pred))} / ¥{n1(serviceRate(copy, pred))}</b></span>
        <span>维护费 {money(operatingFee(g, m))}</span>
        <Tooltip title="试算口径" label="计算说明">
          {term('contribution')}为收入减去{term('serviceCost')}（含版本维护费），计算{term('operatingProfit')}时还要扣除工资和{term('upkeep')}。
        </Tooltip>
      </div>
      <button
        className="primary"
        data-silent
        disabled={!!invalid || val === m.price}
        onClick={() => {
          if (submit({ kind: 'price', sector: m.sector, value: val }) && practicing)
            setView({ ...view, quote: undefined })
        }}
      >
        确认调价至 ¥{val}
      </button>
      {practicing && (
        <button
          className="subtle keep-price"
          disabled={!tested}
          onClick={() => {
            setView({ ...view, quote: undefined })
            teach({ keptPrice: m.id })
          }}
        >
          {tested ? '沿用原价 ¥' + m.price : '拖动滑块试算后，可沿用原价'}
        </button>
      )}
      {competition && m.license === 'api' && <small className={affected ? 'amber' : ''}>
        开放旗舰冲击 · 吸引力扣分 {affected ? '0.15' : '0'} · 剩 {competition.turn + 3 - g.turn} 轮{' '}
        <Tooltip title="开放旗舰冲击">通用评测不超过 {competition.quality} 分且报价高于参考价 ¥{SECTORS[m.sector].price} 时，市场吸引力约降 14%（吸引力评分降低 0.15 分）。</Tooltip>
      </small>}
      {g.expansion?.sector===m.sector && g.expansion.turn+1===g.turn && <small className="mint">受公开体验带动，本轮该领域需求 +15%</small>}
      <PricingPolicy m={m} />
      <div className="product-actions">
        <Act a={{ kind: 'promote', sector: m.sector }}>
          {promotionPartner(me, m.sector) !== undefined ? (me.faction === 0 ? '联动' + SECTORS[promotionPartner(me,m.sector)!].short + '推广 3 轮' : '创意与办公同步推广 3 轮') : '推广 3 轮'}　7M
        </Act>
        {me.faction === 22 && m.license === 'private' && m.released < g.turn &&
          (m.refreshed !== undefined ? <small className="mint">知识库已更新</small> :
          <Act a={{kind:'refresh',sector:m.sector}}>更新知识库 4M</Act>)}
        {m.provider === undefined && m.license !== 'open' && <Act a={{ kind: 'release', sector: m.sector }}>转为开源托管</Act>}
        {m.provider === undefined && <Certificate m={m} />}
      </div>
    </section>
  )
}
function ProductRow({ c, m, s, explain }: { c: Company; m: Model; s?: Sale; explain?: boolean }) {
  const { me, g } = useGame()
  return (
    <div className={'product-row' + (c.id === me.id ? ' mine' : '')} style={mark(FACTIONS[c.faction].color)}>
      <div className="inline">
        <Brand f={c.faction} size={33} />
        <div>
          <b>{m.name}</b>
          <small>
            {c.name}
            {c.id === me.id ? ' · 你' : friendly(g, me.id, c.id) ? ' · 友好伙伴' : ''}
          </small>
        </div>
      </div>
      <span>
        <small>{developerApi(m) && m.apiAdoptions ? '已接入' : '许可'}</small>
        {LICENSE[m.license].name}
      </span>
      <span>
        <small>报价</small>¥{m.price}
      </span>
      <span>
        <small>{explain ? <><Term id="clientFit" label="匹配" /> / <Term id="generalScore" label="评测" /></> : '匹配 / 评测'}</small>
        {customerMatch(g, m)} / {ratedQuality(m)}
        {m.dual ? ' 双档' : ''}
      </span>
      <span className="mint">
        {s ? <><small>{g.finish ? '末轮份额' : '上轮份额'}</small>{s.share}%</>
          : m.released === g.turn && !g.finish ? '待发布' : '暂无成交'}
      </span>
    </div>
  )
}
function PivotService({ m }: { m: Model }) {
  const { g, me, plan, orders, undo } = useGame()
  if (g.finish || me.pivot < 0) return null
  if (me.faction === 19 && me.pivot === 1 && localDevice(m)) {
    const selected = me.privateCloud === m.sector
    const server = me.models.find(cloudServer)
    const pending = orders.findIndex(a => a.kind === 'privateCloud')
    return (
      <div className="spread">
        <small className={cloudClient(me)?.id === m.id ? 'mint' : ''}>
          {server ? '由「' + server.name + '」协同，预留 ' + PRIVATE_CLOUD_LOAD + ' 点算力，额外留住上轮 15% 的客户。' +
            (deviceRetention(g.companies[me.id], m) ? '替代端侧续约的 10%。' : '')
            : (selected ? '端云协同暂停。' : '') + '需要已认证的非端侧大型或旗舰商业 API。'}
        </small>
        {selected && pending >= 0 ? <button className="minor" onClick={() => undo(pending)}>撤销端云协同</button> :
          (server || selected) && <Act small a={{ kind: 'privateCloud', sector: selected ? -1 : m.sector }}>
            {selected ? '关闭端云协同' : me.privateCloud === undefined ? '开启端云协同' : '改选该产品'}
          </Act>}
      </div>
    )
  }
  if (me.faction !== 16) return null
  if (me.pivot === 0 && longText(me, m))
    return <small className="mint">长文缓存 · {m.cacheStreak === 2 ? '单位服务成本比普通版低 10%' :
      m.cacheStreak ? '本轮免长文附加成本，再有销量可再降 10%' : '单位服务成本 +10%，本轮有销量后开始缓存'}</small>
  if (me.pivot !== 1 || m.sector < 3) return null
  const reason = swarmReason(me, m.sector)
  const pending = orders.findIndex(a => a.kind === 'swarm' && a.sector === m.sector)
  const used = swarmUsed(plan.rows)
  return (
    <div className="spread">
      <small className={pending >= 0 ? 'mint' : ''}>{reason || (used && pending < 0 ? '本轮多智能体协作已安排' :
        '深度研究消耗 ' + SWARM_COST + ' 点算力，本轮客户匹配 +' + RESEARCH_MATCH + '。与投标的项目攻关二选一。')}</small>
      {pending >= 0 ? <button className="minor" onClick={() => undo(pending)}>撤销深度研究</button> :
        !reason && !used && <Act small a={{ kind: 'swarm', sector: m.sector }}>深度研究</Act>}
    </div>
  )
}

export function Market() {
  const { g, me, fx, go, view } = useGame()
  const [allProducts, expandProducts] = useState(false)
  const tab = view.tab === 'losses' ? 'portfolio' :
    view.tab === 'portfolio' || view.tab === 'programs' || view.tab === 'projects' ? view.tab : 'sales'
  const portfolio = tab === 'portfolio' ? me.models.map(m => ({ m, sale: fx.sales.find(s => s.id === m.id)! })) : []
  if (view.tab === 'losses')
    portfolio.sort((a, b) => Math.min(0, contribution(a.sale)) - Math.min(0, contribution(b.sale)))
  const sector = view.index ?? me.models[0]?.sector ?? g.env.demand.indexOf(Math.max(...g.env.demand))
  const clients = customers(g)[sector]
  const offer = flagshipOffer(clients)
  const m = me.models.find((o) => o.sector === sector)
  const board = g.companies.flatMap(c => c.sales.filter(s => s.sector === sector))
  const pending = m?.released === g.turn && !g.finish
  const competitors = g.companies
    .map((x) => (x.id === me.id ? me : x))
    .flatMap((c) =>
      c.models
        .filter((a) => a.sector === sector)
        .map((a) => ({ c, m: a, s: c.sales.find((x) => x.id === a.id) }))
    )
    .sort((a, b) => (b.s?.share || 0) - (a.s?.share || 0))
  function design(index: number) {
    go('model', 'editor', index)
  }
  return (
    <div className={'page' + (tab === 'sales' ? ' trading-floor' : '')}>
      <Head name="交易市场" en="MARKETS" icon={ChartNoAxesCombined}>
        <Tabs
          items={[
            ['sales', '市场行情'],
            ['portfolio', '我的产品', me.models.length],
            ['programs', '专项计划'],
            ['projects', '开发者项目'],
          ]}
          muted={!me.models.length ? ['programs', 'projects'] : undefined}
          value={tab}
          set={(k) => go('market', k === 'portfolio' && view.tab === 'loss-prices' ? 'losses' : k, sector)}
        />
      </Head>
      {tab === 'programs' ? (
        <Programs />
      ) : tab === 'projects' ? (
        <Projects />
      ) : tab === 'sales' ? (
        <>
          <div className="segments sector-rail">
            {SECTORS.map((x, i) => {
              const I = sectorIcons[i]
              return (
                <button
                  key={i}
                  className={sector === i ? 'on' : ''}
                  aria-pressed={sector === i}
                  onClick={() => go('market', 'sales', i)}
                >
                  <I size={18} />
                  <b>{x.name}</b>
                  <span>{n1(g.env.demand[i])} 万</span>
                </button>
              )
            })}
          </div>
          <div className="market-grid">
            <div className="stack">
              <section className="panel stack tight market-board">
                <div className="flow">
                  <h3><SectorName i={sector} /></h3>
                  <Tooltip title={clients.buyer.name + ' · 客户偏好'} label={clients.buyer.name}>
                    {clients.info} {clients.buyer.info}
                    {offer && <>旗舰的客户匹配达到行业基线，可加价至 ¥{offer}。</>}
                    <span className="flow">
                      {clients.weights.map((v, j) => <b key={j} style={{ color: COLORS[j] }}>{STATS[j]} {v}%</b>)}
                    </span>
                    客户对许可的选择会随时代改变，集中在同一渠道的供应商会互相分流。
                  </Tooltip>
                  <span className="pill">{LICENSE[clients.buyer.license].name} 优先</span>
                  <span className="fine">价格敏感度 {clients.sensitivity > 1.7 ? '高' : clients.sensitivity > 1.2 ? '中' : '低'}</span>
                  <strong className="display color push"><small>需求</small> {n1(g.env.demand[sector])} 万</strong>
                </div>
                {board.length > 0 && <ShareBar label={g.finish ? '末轮份额' : '上轮份额'} board={board} />}
                <div className="spread fine">
                  {competitors.length > 3 ? (
                    <button className="link" onClick={() => expandProducts(!allProducts)} aria-expanded={allProducts}>
                      {allProducts ? '收起列表' : '展开全部'} · {competitors.length} 家公司
                    </button>
                  ) : <b>{pending ? (competitors.length === 1 ? '本轮拟发布' : '在售 ' + (competitors.length - 1) + ' 家 · 待发布 1 家')
                    : '在售产品 · ' + competitors.length + ' 家公司'}</b>}
                  <span>参考 ¥{clients.price}{board.length > 0 && (g.finish ? ' · 末轮份额' : ' · 上轮份额')}</span>
                </div>
                {competitors.length ? (
                  <div className="market-products" data-expanded={allProducts || competitors.length <= 3 || undefined}>
                    {competitors.map((x, i) => <ProductRow {...x} key={x.m.id} explain={i === 0} />)}
                  </div>
                ) : (
                  <Empty
                    title="尚无玩家进入"
                    detail="抢先发布产品，争取第一批客户。"
                    icon={BriefcaseBusiness}
                  />
                )}
              </section>
              {g.companies.some(c => c.history.some(h => h.sectors[sector])) &&
                <SectorHistory sector={sector} />}
            </div>
            <div className="stack">
              {m ? (
                <PriceEditor key={m.id + ':' + m.price} m={m} rival={competitors.find((x) => x.c.id !== me.id)} />
              ) : (
                <div className="panel stack">
                  <Scene id={3} />
                  <h3>进入{clients.name}</h3>
                  <p>按{clients.buyer.name}的偏好设计模型，进入这个市场。</p>
                  <button className="primary" onClick={() => design(sector)}>
                    设计首款产品 <ArrowRight size={16} />
                  </button>
                </div>
              )}
              {m && (
                <button className="subtle" onClick={() => design(sector)}>
                  <Boxes size={17} />
                  训练下一代模型
                </button>
              )}
            </div>
          </div>
        </>
      ) : !me.models.length ? (
        <Empty title="还没有在售产品" icon={Boxes}>
          <Jump to="model" primary>
            设计模型
          </Jump>
        </Empty>
      ) : (
        <>
          <div className="cols three">
            {[
              [g.finish ? '末轮营收' : '预计营收', money(fx.revenue)],
              [g.finish ? '末轮服务成本' : '预计服务成本', money(fx.service)],
              ['经营中的领域', me.models.length + ' / 5'],
            ].map(([x, v]) => (
              <div className="panel" key={x}>
                <small>{x}</small>
                <h2>{v}</h2>
              </div>
            ))}
          </div>
          <section className="panel stack">
            {portfolio.map(({ m, sale }) => (
                <div className="stack tight portfolio-product" data-sector={m.sector} key={m.id}>
                  <div className="spread">
                    <SectorName i={m.sector} />
                    <small>
                      {turnLabel(g, m.released)} · {SCALE[m.size]} · {ARCH.find((a) => a.id === m.arch)?.name}
                    </small>
                  </div>
                  <ProductRow m={m} c={me} s={me.sales.find((x) => x.id === m.id)} />
                  <PivotService m={m} />
                  <div className="spread portfolio-actions">
                    <div className="flow fine">
                      <span>
                        {g.finish ? '末轮收入' : '预计收入'} {money(sale.revenue)}
                      </span>
                      <span>服务成本 {money(sale.service)}</span>
                      <b className={sale.revenue >= sale.service ? 'mint' : 'danger'}>
                        贡献 {signed(contribution(sale))}M
                      </b>
                      {inStudio(g, m) && <span className="amber">专业制作锁价中</span>}
                      <span>累计 {m.reach} 万</span>
                      {m.certified && <span className="pill mint">已认证</span>}
                      {m.benchmark && <span className="pill mint">{m.benchmark} · {m.certified?'盘古标杆':'标杆待复审'}</span>}
                    </div>
                    <div className="flow">
                      {view.tab === 'losses' && contribution(sale) < 0 && m.released < g.turn && !inStudio(g, m) && !g.finish && (
                        <button className="link" onClick={() => design(m.sector)}>换代</button>
                      )}
                      {availableProgram(me, m.sector) && (
                        <Jump to="market" tab="programs" index={m.sector}>
                          {me.program?.sector === m.sector ? programTitle(me,me.program.service,me.program.endpoint) : '专项计划'}
                        </Jump>
                      )}
                      <button className="link" onClick={() => go('market', view.tab === 'losses' ? 'loss-prices' : 'sales', m.sector)}>
                        调价与推广 <ChevronRight size={14} />
                      </button>
                      {m.released < g.turn && (
                        <Act small a={{ kind: 'retire', sector: m.sector }}>
                          下架
                        </Act>
                      )}
                    </div>
                  </div>
                </div>
              ))}
          </section>
          <small>
            服务成本包括版本维护费。调用量和单位服务成本会影响下轮<Term id="serviceReserve" />。
            每轮可下架一款产品，下架后不再产生维护费与收入。已开放的权重依然保留。
          </small>
        </>
      )}
    </div>
  )
}
function Contract({ t }: { t: Tender }) {
  const { g, me, go, plan, fx, view, can } = useGame()
  const [off, setOff] = useState(0)
  const [outsourced, delegate] = useState(false)
  const outsource = me.faction === 26 && outsourced
  const [cite, setCite] = useState(false)
  const [assist, setAssist] = useState(false)
  const kimi = me.faction === 16 && me.pivot === 1 && t.sector >= 3
  const reason = kimi && (swarmReason(me, t.sector) || (swarmUsed(plan.rows) ? '本轮多智能体协作已安排' :
    fx.supply - plan.used < SWARM_COST ? '还需 ' + SWARM_COST + ' 点可用算力' : ''))
  const swarm = kimi && assist && !reason
  const result = tenderScore(g, me, t, off, cite, swarm)
  const showcase = !!result.casePoints && cite
  const { count, bestRival, comparison, tone } = tenderOutlook(g, me, t, result.value)
  const eligible = !result.reason && !can({ kind: 'tender', id: t.id, discount: off })
  const improve = eligible && result.value < bestRival && result.m && result.m.released < g.turn && !inStudio(g, result.m)
  const design = () => go('model', 'tender', t.id)
  const current = view.tab === 'tenders' && view.index === t.id
  return (
    <section className="panel contract stack" aria-label={t.client} aria-current={current || undefined} tabIndex={-1}>
      <div className="spread">
        <SectorName i={t.sector} />
        <span className="pill">偏好 {LICENSE[t.bonus].name}</span>
      </div>
      <div>
        <h3>{t.client}</h3>
        <p>
          {t.description} · 最低评测 {t.threshold}
        </p>
      </div>
      <div className="spread">
        <span>最高预算</span>
        <strong className="display">{t.reward}M</strong>
      </div>
      <div className="inset stack tight">
        <div className="spread">
          {result.m?.released === g.turn && !g.finish
            ? <span className="fine mint" role="status">已安排发布</span>
            : <span className="fine">本方模型</span>}
          <b>{result.m?.name || '尚未进入'}</b>
        </div>
        <div className="spread">
          <span className="fine"><Term id="generalScore" /></span>
          <strong className={result.reason ? 'amber' : 'mint'}>
            {result.m ? ratedQuality(result.m) : '—'} / {t.threshold}
          </strong>
        </div>
        <div className="spread tender-outlook">
          <small>{count ? '已知对手 ' + count + ' 家' : comparison}</small>
          {!!count && eligible && (
            <b className={'pill ' + tone} aria-live="polite">{comparison}</b>
          )}
        </div>
        {!!count && eligible && (
          <div className="spread tender-outlook">
            <small>按对手未让价估算 · 最高 {bestRival} 分</small>
            {improve && <button className="link" onClick={design}>改进模型 <ArrowRight size={14} /></button>}
          </div>
        )}
      </div>
      {!result.reason && me.nextBid <= g.turn ? (
        <>
          <div className="spread">
            <span>让价 {off}%</span>
            <span className="mint">{term('tenderScore')} {result.value}</span>
          </div>
          <div className="segments discount">
            {discounts.map((x) => (
              <button key={x} className={x === off ? 'on' : ''} onClick={() => setOff(x)}>
                {x}%
              </button>
            ))}
          </div>
          {kimi && (
            <label className="bid-option">
              <input type="checkbox" checked={swarm} disabled={!!reason} onChange={e => setAssist(e.target.checked)} />
              <span>项目攻关 <b>+{PROJECT_BONUS} 分</b>
                <small>{reason || '消耗 ' + SWARM_COST + ' 点算力，实收不变。本轮不能再做深度研究，落标也会消耗算力。'}</small>
              </span>
            </label>
          )}
          {result.client ? (
            <label className="bid-option">
              <input type="checkbox" checked={showcase} disabled={!result.casePoints} onChange={e=>setCite(e.target.checked)}/>
              <span>带「{result.client}」案例投标{!!result.casePoints&&<b className="nowrap">+{result.casePoints} 分</b>}
                <small>{!result.casePoints?'让价已达上限，保留额外续约。':
                  showcase?'按让价 '+result.scoredDiscount+'% 计分，实收不变。无论中标与否，本轮均无额外续约。':
                  '不使用案例时，额外保留该领域上轮 '+PANGU_KEEP*100+'% 的客户。'}</small>
              </span>
            </label>
          ) : result.m && panguProject(me,result.m) ? (
            <small className="mint">中标后建立盘古标杆。下轮起，额外保留该领域上轮 {PANGU_KEEP*100}% 的客户，也可带案例投标。</small>
          ) : me.faction===12&&me.pivot===1&&result.m?.license==='private'&&(
            <small>{result.m.benchmark?'重新认证即可恢复「'+result.m.benchmark+'」标杆权益。':'先通过可靠性认证，再中标即可建立盘古标杆。'}</small>
          )}
          {me.faction === 26 && (
            <label className="bid-option">
              <input type="checkbox" checked={outsource} onChange={e => delegate(e.target.checked)}/>
              <span>委托交付<small>中标后，你将支付合同款的 25% 作为交付费，下轮仍可投标。</small></span>
            </label>
          )}
          <Act primary a={{ kind: 'tender', id: t.id, discount: off, ...(outsource && {outsource:true}), ...(showcase && {showcase:true}), ...(swarm && {swarm:true}) }}>
            投标 {deliveryIncome(result.reward,outsource)}M
          </Act>
        </>
      ) : result.reason && (
        <button className="subtle" onClick={design}>
          {result.reason} · 前往设计 <ArrowRight size={15} />
        </button>
      )}
    </section>
  )
}
function Partner({ c }: { c: Company }) {
  const { g, me, orders } = useGame()
  const [deal, set] = useState<PactKind>('research')
  const [bonus, setBonus] = useState(0)
  const current = pactBetween(g, me.id, c.id),
    offer = g.offers.find((p) => p.to === me.id && p.from === c.id)
  const proposed = orders.some(a => a.kind === 'propose' && a.to === c.id)
  const accepted = orders.some(a => a.kind === 'accept' && a.from === c.id)
  const reply = accepted ? <span className="mint">已接受 · 待结算</span> : (
    <Act a={{ kind: 'accept', from: c.id }} primary>{current ? '同意续约' : '接受邀请'}</Act>
  )
  return (
    <div className="panel stack">
      <div className="spread">
        <CompanyLabel c={c} size={40} />
        <Jump to="business" tab="diplomacy" index={c.id}>
          {estranged(g, me.id, c.id) ? '争端' : friendly(g, me.id, c.id) ? '友好' : '外交'}
        </Jump>
      </div>
      {estranged(g, me.id, c.id) ? (
        <div className="note">
          <h4>争端期间暂停合作</h4>
          <Jump to="business" tab="diplomacy" index={c.id}>
            提议和解
          </Jump>
        </div>
      ) : current ? (
        <>
          <div className="note">
            <h4>{PACTS[current.deal].name} · 剩余 {current.end - g.turn} 轮</h4>
            <p>{PACTS[current.deal].desc}。</p>
            {!!current.bonus && (
              <small>
                {g.companies[current.from].name} 向 {g.companies[current.to].name} 支付了 {current.bonus}M 签约金
                {current.deal === 'cloud' ? ' · ' + g.companies[current.from].name + ' 优先购卡' : ''}
              </small>
            )}
          </div>
          {canRenewPact(g, current) && (proposed ? <span className="mint">续约邀请已列入计划</span> :
            <Act a={{ kind: 'propose', deal: current.deal, to: c.id }}>邀请续约 3 轮</Act>)}
          {offer && <><small>对方邀请按原条件续约 3 轮，本轮答复。</small>{reply}</>}
        </>
      ) : (
        <>
          {offer && (
            <>
              <div className="note">
                <h4>
                  {c.name} 邀你{PACTS[offer.deal].name}
                </h4>
                <p>签约后的 3 轮，{PACTS[offer.deal].desc}。</p>
                {!!offer.bonus && (
                  <b className="mint">
                    签约后你将收到 {offer.bonus}M 签约金{offer.deal === 'cloud' ? '，对方可优先购买你公开出售的显卡' : ''}
                  </b>
                )}
              </div>
              {reply}
            </>
          )}
          {!accepted && (
            <>
              {offer && <small>也可暂不接受，向对方提出新条件。</small>}
              <Field
                label="合作方式"
                value={deal}
                set={set}
                options={Object.entries(PACTS).map(([k, x]) => [k as PactKind, x.name])}
              />
              <p>{PACTS[deal].desc}，为期 3 轮。{deal === 'cloud' && '若你支付签约金，合作期间可优先购买对方公开出售的显卡，优先级高于友好公司。'}</p>
              <Field
                label="附带签约金"
                value={bonus}
                set={setBonus}
                options={[
                  [0, '不附加资金'],
                  [6, '支付 6M'],
                  [12, '支付 12M'],
                ]}
              />
              {!!bonus && (
                <small>
                  你发出邀请时需要预留签约金。双方签约后，对方收到这笔钱。若未签约，签约金会退给你。
                </small>
              )}
              {proposed ? (
                <span className="mint">邀请已列入计划</span>
              ) : (
                <Act a={{ kind: 'propose', deal, to: c.id, ...(bonus ? { bonus } : {}) }}>发起合作</Act>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
function Meetup() {
  const { g, me, plan } = useGame()
  const [choice, setChoice] = useState('')
  const hub = me.faction === 15 && me.pivot === 0
  const options = hub ? communityJobs(g).flatMap(job => g.companies.flatMap(c =>
    c.opened.flatMap(m => {
      const score = fitProject(g, c.id === me.id ? me : c, m, job, c.id === me.id, m.id)
      return score ? [{ id: m.id, title: SECTORS[m.sector].short + ' · ' + c.name + ' / ' + m.name + ' · ' + score.value + ' 分' }] : []
    }))) : []
  const row = plan.rows.find(r => r.action.kind === 'meetup')
  const pending = row?.action
  const cost = row ? -row.cash : meetupCost(me)
  const recommend = pending?.kind === 'meetup' ? pending.recommend : options.find(x => x.id === choice)?.id
  const entrants = communityJobs(g).flatMap(job => {
    const pick = proposal(g, me, job, true, recommend)
    return pick && developerApi(pick.model) ? [SECTORS[job.sector].short] : []
  })
  return <>
    <p>花费 {cost}M · 生态分 +2.5 · 声誉 +2 · 社区评分 +3 · 下轮不能举办{' '}
      <Tooltip title="开发者日规则">开源模型从开放权重的下一轮起自动参选。自研商业 API 仅在活动当轮参选，入选后该版本的用户计入生态。换代后须重新接入。{API_DAY_RULE}</Tooltip>
    </p>
    {me.models.some(developerApi) && <small>
      {entrants.length ? `本轮可送选 API · ${entrants.join('、')}。有 API 入选，本场另获 ${apiDayBonus(me)} 点生态分，只计一次。` : '本轮暂无可入围的自研 API'}
      {' '}<Jump to="market" tab="projects">查看项目</Jump>
    </small>}
    {me.faction === 15 && me.pivot >= 0 && (
      <small className={cost < METRIC.meetup ? 'mint' : ''}>
        {cost < METRIC.meetup ? '本次抵扣 ' + (METRIC.meetup - cost) + 'M' : '社区采用或同行衍生后可省 ' + MEETUP_SAVING + 'M'}{' '}
        <Tooltip title="开发者日优惠">社区采用你的开源模型，或同行用它训练新模型，你下次办活动就能省 {MEETUP_SAVING}M。{hub && '推荐的同行模型入选也能获得优惠。'}优惠不叠加。</Tooltip>
      </small>
    )}
    {hub && <>
      <small>推荐同行模型入选 · 科研 +2 · 生态分 +1 · 下次省 {MEETUP_SAVING}M{' '}
        <Tooltip title="开发者日推荐">推荐一个已开放权重的版本，评选时该版本因发布较早所扣的分数减半，设备上限放宽一档。推荐同行模型入选时，你获得推荐奖励，采用次数仍计给原作者。</Tooltip>
      </small>
      <select style={{minWidth:0,maxWidth:'100%'}} aria-label="开发者日推荐模型" value={recommend ?? ''} disabled={!!pending || !options.length}
        onChange={e => setChoice(e.target.value)}>
        <option value="">{options.length ? '本次不推荐' : '暂无符合项目要求的版本'}</option>
        {options.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}
      </select>
    </>}
    <Act primary a={{ kind: 'meetup', ...(recommend && { recommend }) }}>举办活动</Act>
  </>
}

export function Business() {
  const { g, me, go, view, open, invites } = useGame()
  const cityUnlock = cityLimit(g) ? undefined : CITIES_OPEN[0] + ' 年开放'
  const tab =
    view.tab === 'diplomacy'
      ? 'diplomacy'
      : view.tab === 'cities'
        ? 'cities'
        : view.tab === 'partners'
          ? 'partners'
          : view.tab === 'community'
            ? 'community'
            : 'tenders'
  return (
    <div className="page">
      <Head name="商务会馆" en="EXCHANGE" icon={Handshake}>
        <Tabs
          items={[
            ['tenders', '招标大厅'],
            ['partners', '公司合作', Number(invites.deals.length > 0)],
            ['community', '开发者社区'],
            ['cities', '城市网络'],
            ['diplomacy', '外交', Number(invites.proposals.length > 0)],
          ]}
          locked={{ cities: cityUnlock }}
          value={tab}
          set={(t) => go('business', t)}
        />
      </Head>
      {tab === 'diplomacy' ? (
        <Diplomacy key={view.index ?? -1} />
      ) : tab === 'cities' ? (
        cityUnlock ? (
          <Empty icon={BriefcaseBusiness} title={'城市网络 · ' + cityUnlock}
            detail="届时可用在售产品竞标城市分部，连接自有或伙伴的分部。">
            <Jump to="market">查看在售产品</Jump>
          </Empty>
        ) : <Cities />
      ) : tab === 'tenders' ? (
        <>
          <div className="flow tender-guide">
            {me.nextBid > g.turn ? <b role="status" className="amber">正在交付上轮订单，本轮暂停投标</b> : <>
              {g.turn - (me.lastPenalty ?? -10) <= 3 && <p className="danger">谴责处罚期间，{term('tenderScore')} −6。</p>}
              <p>每轮限投 1 份 · 中标商业分 +5 · 落标科研 +2 · 自行交付下轮停投</p>
            </>}
            <Tooltip title="投标评分公式" label="计分规则">
              {term('tenderScore')} = 通用评测 + 许可匹配 6 分 + 认证 3 分 + 声誉 × 0.095 + 让价百分数 × {TENDER_RATE} + 投标加成。
              谴责期间扣 6 分。最高分中标，同分按本局种子抽签。评测未达标时，不能靠让价取得投标资格。
              分差按已知对手未让价的最高分估算。对方是否投标、让价或发布新品，要等结算才知道。
            </Tooltip>
            <button className="link nowrap push" onClick={() => open('finance')}>
              技术咨询 <ArrowRight size={14} />
            </button>
          </div>
          <div className={'cols ' + (g.env.tenders.length === 3 ? 'three' : 'two')}>
            {g.env.tenders.map((t) => (
              <Contract key={g.turn+'-'+t.id} t={t} />
            ))}
          </div>
        </>
      ) : tab === 'partners' ? (
        <>
          <div className="spread">
            <h3>战略伙伴　{activePacts(g, me.id).length} / 2</h3>
            <Tooltip title="合作期限与名额">最多同时签订两份协议。剩余 2 轮时任一方可邀请续约，下一轮答复。续约沿用原席位和购卡优先权，不再收付签约金，不增加新合作次数或签约治理分。</Tooltip>
          </div>
          <p>邀请与接受各限 1 次 / 轮 · 下轮答复 · 签约后合作 3 轮</p>
          <div className="cols two">
            {g.companies
              .filter((c) => c.id !== me.id)
              .sort((a, b) => Number(b.id === view.index) - Number(a.id === view.index))
              .map((x) => (
                <Partner key={x.id} c={x} />
              ))}
          </div>
        </>
      ) : (
        <div className="cols two">
          <div className="panel stack">
            <Scene id={4} />
            <h3>开发者日</h3>
            <Meetup />
          </div>
          <div className="stack">
            <Section title="社区足迹">
              <div className="spread rule">
                <span><Term id="openWeights" /></span>
                <b>{me.openCount}</b>
              </div>
              <div className="spread rule">
                <span>同行衍生</span>
                <b>{me.forks}</b>
              </div>
              <div className="spread rule">
                <span>开源采用</span>
                <b>{me.communityForks || 0}</b>
              </div>
              <div className="spread rule">
                <span>API 接入次数</span>
                <b>{apiAdoptions(me)}</b>
              </div>
              <div className="spread rule">
                <span>生态覆盖领域</span>
                <b>{ecosystemCoverage(me)} / 5</b>
              </div>
              <div className="spread rule">
                <span>{g.finish ? '末轮' : '上轮'}生态用户</span>
                <b>{n1(ecosystemUsers(g.companies[me.id]))} 万</b>
              </div>
              <div className="spread rule">
                <span>采用外部权重</span>
                <b>{me.licensed}</b>
              </div>
              <div className="spread rule">
                <span>累计生态</span>
                <b>{me.eco}</b>
              </div>
            </Section>
            <Section title="开发者项目">
              <div className="stack">
                <p>
                  每次同行衍生 · 生态分 +{openRewards(me).peer} · 声誉 +0.5{openRewards(me).peerResearch > 0 && ' · 科研 +1'}{' '}
                  <Tooltip title="同行衍生奖励">你开放权重后，同行从下一轮起就能用它训练新模型。每当同行发布一款基于这些权重的衍生模型，你都会获得奖励。你的开源模型仍可收取托管费用。</Tooltip>
                </p>
                <Jump to="market" tab="projects">
                  查看开发者项目
                </Jump>
                <Jump to="model" tab="library">
                  浏览开放权重
                </Jump>
                <Jump to="market" tab="portfolio">
                  管理在售产品
                </Jump>
              </div>
            </Section>
          </div>
        </div>
      )}
    </div>
  )
}
