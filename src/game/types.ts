// 值类型可以安全地保存为 JSON。所有轮、席位、领域索引均从 0 开始。
export type Five = [number, number, number, number, number]
export type Quad = [number, number, number, number]
export type Route = 'tech' | 'market' | 'eco' | 'civic'
export type Victory = Route | 'score'
export type PactKind = 'research' | 'cloud' | 'channel'
export type Policy = 'normal' | 'focus' | 'service' | 'commons' | 'lean'
export type License = 'api' | 'open' | 'private'
export type Scenario = 'standard' | 'silicon' | 'public' | 'enterprise' | 'winter'
export type Difficulty = 'easy' | 'normal' | 'hard'
export type Style = 'invent' | 'sell' | 'share' | 'adapt' | 'guard'
export type Config = {
  origins?: boolean
  golden?: boolean
  grace?: number
  seed: string
  speed: 1 | 2 | 3
  scenario: Scenario
  difficulty: Difficulty
  seats: number
}
export type Player = { name: string; faction: number; bot: boolean; style?: Style }
export type Effect = {
  stat?: Five
  lab?: number
  extraGpu?: number
  build?: number
  train?: number
  sales?: number
  research?: number
  serve?: number
  tender?: number
  open?: number
  trust?: number
  cash?: number
  grant?: number
  bid?: number
  license?: number
  community?: number
}
export type Faction = {
  name: string
  badge: string
  about: string
  bonus: string
  perk: Effect
  color: string
  models: string
  style: Style
  sector: number
}
export type Talent = {
  name: string
  job: string
  text: string
  perk: Effect
  salary: number
  base: number
}
export type Tech = {
  id: string
  branch: number
  level: number
  name: string
  explanation: string
  year: number
  cost: number
  requires: string[]
  effect: Effect
  detail: string
  boost: string
  option?: boolean
}
export type Sector = {
  name: string
  short: string
  weights: Five
  interest: number
  price: number
  growth: number
  sensitivity: number
  info: string
}
export type Design = {
  name: string
  sector: number
  arch: string
  size: number
  data: Quad
  method: string
  license: License
  price: number
  base?: string
  operation?: true
}
export type Pricing = 'manual' | 'median' | 'premium' | 'margin' | 'undercut' | 'studio'
export type Center = 'lab' | 'grid' | 'review' | 'hub'
export type Model = Design & {
  /** 本版本被开发者项目接入的次数。只在在售商业 API 上贡献生态用户。 */
  apiAdoptions?: number
  adapted?: true
  migrated?: true
  cacheStreak?: number
  swarmTurn?: number
  benchmark?: string
  caseBidTurn?: number
  pricing?: Pricing
  lockedUntil?: number
  refreshed?: number
  provider?: number
  sourceId?: string
  compact?: boolean
  dual?: boolean
  incident?: boolean
  id: string
  owner: number
  released: number
  stat: Five
  quality: number
  unit: number
  cost: number
  compute: number
  reach: number
  margin: number
  retired?: number
  certified?: boolean
}
// 只保留最近一次成交的需求和价格参数，不保留上一局面或其他公司的计划。
export type MarketReplay = {
  appeal: {
    base: number
    reference: number
    sensitivity: number
    age: number
    rivalry?: boolean
    studio?: boolean
    premiumUntil?: number
  }
  field: { owner: number; rating: number; local: number; retained: number }[]
  seats: number
  demand: number
  rate: number
  invoice: number
  unit: number
  fee: number
}
export type Sale = {
  replay?: MarketReplay
  authorFee?: number
  id: string
  owner: number
  sector: number
  units: number
  revenue: number
  service: number
  load: number
  share: number
  rating: number
}
// 领域历史只存公开报价、用户比例与扣除服务成本后的产品贡献。null 表示该轮未营业。
export type SectorSnapshot = [price: number, share: number, margin: number]
export type RecordLine = {
  sectors: (SectorSnapshot | null)[]
  cash: number
  score: number
  tech: number
  market: number
  eco: number
  civic: number
  share: number
  income: number
  profit: number
}
export type StandardFamily = 'api' | 'open' | 'private'
export type Standard = {
  founder: number
  name: string
  family: StandardFamily
  installed: number
  strength: number
  established: number
  terms?: number
}
export type Wave = {
  id: number
  turn: number
  pioneer: number
  progress: number
  standard?: Standard
  share: number
  members: number[]
}
export type Cycle = 'winter' | 'steady' | 'boom' | 'bubble'
export type Industry = {
  waves: Wave[]
  race: number[][]
  standards: Standard[]
  start: number
  adoption: number[]
  grid: {
    demand: number
    external: number
    offered: number
    filled: number
    peer: number
    spot: number
    price: number
  }[]
  phase: Cycle
  heat: number
  risk: number
  age: number
  cause: string
  diagram: { heat: number; risk: number; phase: Cycle; volume: number; investment: number; cuts: number }[]
}
export type Service = 'free'|'priority'|'support'
export type Program = {service:Service;sector:number;start:number;endpoint?:true}
export type CommunityJob = {name:string;sector:number;limit:number;weight:number}
export type CommunityWin = CommunityJob & {turn:number;owner:number;model:string;value:number;api?:true}
export type CardUse = 'training' | 'service'
export type AscendDesign = 'link' | 'industry'
// 原有批次均为 NVIDIA。品牌随设备流转，不能根据经销商反推。
export type CardBuild = { brand?: 'nvidia' | 'ascend'; design?: AscendDesign }
export type Card = CardBuild & { generation: number; use: CardUse; enhanced?: true; dgx?: true }
export type InstalledCard = Card & { vendor: number; turn: number }
export type CardOffer = Card & { quantity: number; cost: number; price: number; to: number; turn: number; soldFromLot?: number | 'self' }
export type CardTrade = Card & { vendor: number; buyer: number; quantity: number; price: number; turn: number; customer?: string }
export type Position = 'friend' | 'peace' | 'agree' | 'sever' | 'denounce'
export type Statement = { kind: 'statement'; to: number; move: Position }
export type Relationship = {
  a: number
  b: number
  until: number
  status: 'neutral' | 'friend' | 'conflict'
  pending?: { from: number; kind: 'friend' | 'peace'; turn: number }
  requestTurn?: number
  grievance?: { by: number; turn: number; kind?: 'sever' | 'undercut'; sector?: number; reason: string; covered?: boolean }
  condemned?: { by: number; turn: number; reason: string }
}
export type Company = Player & {
  id: number
  style: Style
  cash: number
  science: number
  cluster: number
  labLevel: number
  capacityInvestment?: 'foundry' | 'dataCenter'
  rep: number
  team: { talent: number; end: number; renewed?: boolean }[]
  leased: { units: number; end: number }[]
  techs: string[]
  firsts: number
  models: Model[]
  retired: Model[]
  opened: Model[]
  policy: Policy
  sales: Sale[]
  campaigns: number[]
  tech: number
  market: number
  eco: number
  papers: { topic: number; published: boolean }[]
  civic: number
  audits: number
  sectorsAudited: number[]
  votes: number
  deals: number
  meetups: number
  proofs: { test: number; model: string; turn: number; value: number }[]
  program?:Program
  privateCloud?: number
  meetupCredit?: true
  endpointOffers?: string[]
  operationBonus?: 3 | 6
  dgxRestock?: { generation: number; turn: number }
  cloudRenewal?: number
  communityForks?:number
  deployment?: number
  fundingBoost?: boolean
  hosted: number
  cards?: InstalledCard[]
  stock?: CardOffer
  // 只保留最近一次定型。旧库存、装机和成交各自携带出厂时的性能。
  gpuDesign?: { generation: number; focus: CardUse | AscendDesign | 'standard' }
  sold?: number
  cardRevenue?: number
  lastCensure?: number
  lastPenalty?: number
  lastAppealable?: number
  profits: number
  revenue: number
  tenders: number
  forks: number
  licensed: number
  roundsLed: number
  count: number
  openCount: number
  best: number
  cuts: number
  invested: number
  brand: number[]
  history: RecordLine[]
  rescued: number
  freezeUntil?: number
  lastBreach?: number
  incidents?: number
  center?: Center
  centerTurn?: number
  medals: string[]
  pivot: number
  standard: number
  equity: number
  financing: number
  nextRaise: number
  nextMeet: number
  nextBid: number
  project: Record<Route, number>
}
export type Tender = {
  id: number
  client: string
  sector: number
  threshold: number
  reward: number
  bonus: License
  description: string
}
export type City = { index: number; sector: number; type: number; owner: number; end: number }
export type Bid = { kind: 'bid'; which: 'talent' | 'compute'; target: number; amount: number }
export type Recruitment = { talent: number; owner: number; bidder: number; amount: number; turn: number }
export type Action =
  | { kind: 'origin'; index: number }
  | { kind: 'research'; tech: string; publish?: boolean }
  | { kind: 'launch'; design: Design }
  | { kind: 'listModel'; source: string; price: number }
  | { kind: 'refresh'; sector: number }
  | { kind: 'reserveCluster' }
  | { kind: 'audit'; sector: number }
  | { kind: 'retire'; sector: number }
  | { kind: 'city'; index: number; tier: number }
  | Statement
  | ({ kind: 'supply'; use: CardUse; quantity: number; price: number; to: number; develop?: true } & CardBuild)
  | { kind: 'quote'; price: number; to: number }
  | { kind: 'withdraw' }
  | { kind: 'buyCard'; vendor: number; slot: number }
  | { kind: 'host'; units: number; rate: 60 | 75 | 90 }
  | { kind: 'paper'; topic: number; published: boolean }
  | { kind: 'trial'; test: number; sector: number }
  | {kind:'program';sector:number;service:Service|'off';endpoint?:true}
  | { kind: 'privateCloud'; sector: number }
  | { kind: 'swarm'; sector: number }
  | { kind: 'price'; sector: number; value: number }
  | { kind: 'pricing'; sector: number; policy: Pricing }
  | { kind: 'routing'; sector: number; dual: boolean }
  | { kind: 'center'; option: Center }
  | { kind: 'recruit'; talent: number; amount: number }
  | { kind: 'retain'; talent: number }
  | { kind: 'release'; sector: number }
  | { kind: 'publishArchive'; model: string }
  | { kind: 'promote'; sector: number }
  | { kind: 'policy'; value: Policy }
  | { kind: 'expand' | 'lab' | 'study' | 'consult' | 'lease' }
  | { kind: 'meetup'; recommend?: string }
  | { kind: 'tender'; id: number; discount: number; outsource?: boolean; showcase?: true; swarm?: true }
  | { kind: 'propose'; to: number; deal: PactKind; bonus?: number }
  | { kind: 'accept'; from: number }
  | { kind: 'vote'; value: string }
  | { kind: 'choice'; index: number }
  | { kind: 'project'; path: Route; hearing?: boolean }
  | { kind: 'pivot'; index: number }
  | { kind: 'finance' | 'sellCluster' }
  | { kind: 'sponsor'; index: number }
  | { kind: 'createStandard'; family: StandardFamily; name: string }
  | { kind: 'join'; founder: number }
  | Bid
export type Pact = { from: number; to: number; deal: PactKind; end: number; bonus?: number }
export type News = {
  title: string
  text: string
  sector?: number
  factor?: number
  chip?: number
  perk?: Effect
}
export type Decision = {
  title: string
  text: string
  year?: number
  source?: string
  fact?: string
  options: {
    name: string
    detail: string
    cash?: number
    science?: number
    rep?: number
    eco?: number
    civic?: number
    gpu?: number
    brand?: number
    capacityInvestment?: Company['capacityInvestment']
  }[]
}
export type Round = {
  news: number
  demand: number[]
  spot: number
  hardware: number
  talent: number[]
  infrastructure: { client: string; units: number; ceiling: number }
  inference: number[]
  lot: number
  floor: number
  tenders: Tender[]
  ballot: string[]
  decision: number
}
export type Ledger = {
  turn: number
  estimate?: { profit: number; shares: Record<number, number> }
  records?: string[]
  advantages?: string[]
  authorIncome?: number
  revenue: number
  service: number
  salary: number
  upkeep: number
  grant: number
  dividends: number
  royalty: number
  hosting: number
  hardware: number
  discount: number
  profit: number
  orders: number
  spend: number
  transfers?: number
  emergency?: number
  bids: number
  delta: number
  science: number
  lines: { kind: 'info' | 'good' | 'warn' | 'star'; text: string }[]
}
export type Milestone = { title: string; text: string; who: number; turn: number }
export type OriginRecord = { picks: number[]; gains: number[] }
export type Origins = { records: OriginRecord[]; points: Quad[]; leaders: number[]; trend: number }
export type Episode = { id: number; first: number; elapsed: number; progress: number[] }
export type Handoff={seat:number;year:number;mode:'auto'|'history'|'entry'|'hold'|'strategy'}
export type Match = {
  handoff?:Handoff
  episode?: Episode
  origins?: Origins
  version: 1
  chosen: Player[]
  config: Config
  turn: number
  companies: Company[]
  env: Round
  available: string[]
  insights: string[]
  founders: Record<string, number[]>
  publications?: Record<string, 'private' | 'public' | 'cited'>
  flagships?: { id: string; stage: number; turn: number; sector: number; quality: number }[]
  expansion?: { stage: number; turn: number; sector: number }
  pacts: Pact[]
  offers: Pact[]
  relations?: Relationship[]
  recruiting?: Recruitment[]
  community?:CommunityWin[]
  trades?: CardTrade[]
  cities: City[]
  industry: Industry
  rule: string
  ruleEnd: number
  demandBase: number[]
  log: Milestone[]
  reports: Ledger[]
  finish?: { winner: number; victory: Victory; shared: number[] }
}
export type Plan = {
  me: Company
  nextOperation?: 3 | 6
  production?: CardOffer
  ap: number
  rows: { action: Action; label: string; cash: number; science: number; ap: number; advantage?: string }[]
  used: number
  overflow: number
  error?: string
}
