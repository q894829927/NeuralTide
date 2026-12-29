import type { Match, Company, Plan, Recruitment } from './types'
import { TALENTS } from './catalog'
import { lengthOf } from './history'
import { maxBy, rng, round, shuffled } from './math'

// 竞聘者预留一个岗位，原公司在下轮有一次跟价权。新合约从再下一轮起算。
export const openSeats = (g: Match, c: Company) =>
  3 - c.team.length - Number(!!g.recruiting?.some((o) => o.bidder === c.id))
export const incumbent = (g: Match, talent: number) =>
  g.companies.find((x) => x.team.some((e) => e.talent === talent))
export const reserveBid = (talent: number) => TALENTS[talent].base + 8
export function recruitReason(g: Match, c: Company, talent: number, amount: number) {
  if (!Number.isInteger(talent) || !TALENTS[talent]) return '请选择专家'
  if (g.turn + 2 >= lengthOf(g)) return '合约来不及生效'
  const seller = incumbent(g, talent),
    slot = seller?.team.find((x) => x.talent === talent)
  if (!seller || seller.id === c.id || !slot || slot.end <= g.turn || slot.end > g.turn + 2)
    return '只可竞聘合约最后 2 轮的同行专家'
  if (slot.renewed) return '这位专家已续约一次，合约到期后回到公开人才池'
  if (g.recruiting?.some((o) => o.talent === talent || o.bidder === c.id)) return '正在等待续约答复'
  if (openSeats(g, c) < 1) return '团队已满'
  if (!Number.isInteger(amount) || amount < reserveBid(talent) || amount > 60) return '报价超出范围'
  return ''
}
export function settleRecruitment(g: Match, old: Match, plans: Plan[], term: number) {
  const announce = (i: number, text: string) => g.reports[i].lines.push({ text, kind: 'info' })
  const refund = (i: number, n: number) => {
    g.companies[i].science += 2
    g.reports[i].science += 2
    g.companies[i].cash = round(g.companies[i].cash + n)
    g.reports[i].transfers = round((g.reports[i].transfers ?? 0) + n)
  }
  for (const o of old.recruiting ?? []) {
    const stay = plans[o.owner].rows.some((x) => x.action.kind === 'retain' && x.action.talent === o.talent)
    const team = g.companies[o.owner],
      next = g.companies[stay ? o.owner : o.bidder]
    if (stay) refund(o.bidder, o.amount)
    else {
      // 合同生效后，前一轮冻结的金额转为签约支出。
      const r = g.reports[o.bidder]
      r.transfers = round((r.transfers ?? 0) + o.amount)
      r.spend = round(r.spend + o.amount)
    }
    team.team = team.team.filter((x) => x.talent !== o.talent)
    next.team.push({ talent: o.talent, end: g.turn + 1 + term, renewed: stay })
    const name = TALENTS[o.talent].name
    const msg = stay
      ? `${next.name} 与${name}同价续约 ${term} 轮。`
      : `${name}转投 ${next.name}，新合约为期 ${term} 轮。`
    announce(o.owner, msg)
    announce(o.bidder, msg + (stay ? `你收回 ${o.amount}M 签约金，并获得 2 点科研。` : ''))
    g.log.push({ turn: g.turn, who: next.id, title: stay ? '专家续约' : '专家跳槽', text: msg })
  }
  const offers = plans.flatMap((p) =>
    p.rows.flatMap(({ action: a }) =>
      a.kind === 'recruit'
        ? [
            {
              owner: incumbent(old, a.talent)!.id,
              talent: a.talent,
              bidder: p.me.id,
              amount: a.amount,
              turn: g.turn,
            },
          ]
        : []
    )
  )
  const pending: Recruitment[] = []
  for (const talent of new Set(offers.map((x) => x.talent))) {
    const bids = offers.filter((x) => x.talent === talent)
    const win = maxBy(
      shuffled(bids, rng(g.config.seed + '/recruit/' + g.turn + '/' + talent)),
      (x) => x.amount
    )!
    const n = TALENTS[talent].name
    for (const b of bids)
      if (b !== win) {
        refund(b.bidder, b.amount)
        announce(b.bidder, `你在${n}的竞聘中落选，收回 ${b.amount}M 签约金，并获得 2 点科研。`)
      }
    pending.push(win)
    const current = g.companies[win.owner]
    current.team = current.team.map((x) => (x.talent === talent ? { ...x, end: g.turn + 2 } : x))
    announce(
      win.owner,
      `${g.companies[win.bidder].name} 向${n}开出 ${win.amount}M 的签约金，下轮可同价续约。`
    )
    announce(win.bidder, `你在${n}的竞聘中胜出，已预留 ${win.amount}M 签约金，等待原公司答复。`)
  }
  g.recruiting = pending
}
