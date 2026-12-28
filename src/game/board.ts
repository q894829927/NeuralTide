import type { Decision } from './types'

export const majorInvestment = (option: Decision['options'][number]) => (option.cash ?? 0) <= -75

// 临时来信分阶段洗牌。每封信至少有一个不花资金和科研的选项。
export const GROWTH: Decision[] = [
  {
    title: '连锁企业扩大试点',
    text: '客户想把试点推广到全国，但各地的系统各不相同。总部希望你们给出统一的交付方案。',
    options: [
      { name: '派驻交付团队', detail: '资金 −24M，全领域品牌 +9，声誉 +3', cash: -24, brand: 9, rep: 3 },
      { name: '开放适配工具', detail: '生态 +4，科研 +5', eco: 4, science: 5 },
      { name: '交给当地代理', detail: '资金 +16M', cash: 16 },
    ],
  },
  {
    title: '机房招租',
    text: '一批机房租约集中到期。运营商愿意给整批接手的公司折扣，也接受几家公司合租。',
    options: [
      { name: '整批包租', detail: '资金 −28M，3 轮算力 +16', cash: -28, gpu: 16 },
      { name: '与高校合租', detail: '资金 −8M，3 轮算力 +5，科研 +7', cash: -8, gpu: 5, science: 7 },
      { name: '协助设备验收', detail: '资金 +12M，声誉 +2', cash: 12, rep: 2 },
    ],
  },
  {
    title: '研究团队准备独立创业',
    text: '几名工程师想带着原型成立新公司。留下团队需要追加研发预算，合作方也愿意接手这个项目。',
    options: [
      { name: '内部孵化', detail: '资金 −36M，科研 +24', cash: -36, science: 24 },
      { name: '支持独立创业', detail: '生态 +5，声誉 +2', eco: 5, rep: 2 },
      { name: '转让原型', detail: '资金 +20M，科研 −4', cash: 20, science: -4 },
    ],
  },
  {
    title: '客户要求导出数据',
    text: '几家大客户提议统一数据格式，方便以后更换供应商。销售团队担心客户流失，开发者却看到了新机会。',
    options: [
      { name: '开发双向迁移工具', detail: '资金 −22M，治理 +4，全领域品牌 +6', cash: -22, civic: 4, brand: 6 },
      { name: '公布接口规范', detail: '生态 +4，治理 +2', eco: 4, civic: 2 },
      { name: '按次收取迁移费', detail: '资金 +18M，声誉 −2', cash: 18, rep: -2 },
    ],
  },
  {
    title: '数据授权续签',
    text: '内容平台调整了训练数据的授权方式。独家授权的报价很高，同行提议一起建设公共数据集。',
    options: [
      { name: '取得独家授权', detail: '资金 −42M，科研 +20，全领域品牌 +5', cash: -42, science: 20, brand: 5 },
      { name: '共同整理数据', detail: '科研 +8，生态 +3', science: 8, eco: 3 },
      { name: '公开授权清单', detail: '治理 +3，声誉 +3', civic: 3, rep: 3 },
    ],
  },
]

export const MATURE: Decision[] = [
  {
    title: '全球云服务中断',
    text: '骨干网络故障，多地客户同时离线。备用机房只剩最后一批空位，行业联盟正在协调恢复顺序。',
    options: [
      { name: '包下异地备用机房', detail: '资金 −80M，全领域品牌 +14，声誉 +5', cash: -80, brand: 14, rep: 5 },
      { name: '优先恢复公共服务', detail: '治理 +5，声誉 +2', civic: 5, rep: 2 },
      { name: '共享故障排查工具', detail: '科研 +9，生态 +4', science: 9, eco: 4 },
    ],
  },
  {
    title: '先进封装产线停工',
    text: '关键供应商暂停交货。同行提议联合验证替代工艺，另一家工厂则希望出售整套专利。',
    options: [
      { name: '买断替代工艺', detail: '资金 −90M，科研 +32，全领域品牌 +6', cash: -90, science: 32, brand: 6 },
      { name: '联合验证', detail: '科研 +10，生态 +3', science: 10, eco: 3 },
      { name: '转让交货名额', detail: '资金 +28M，声誉 −3', cash: 28, rep: -3 },
    ],
  },
  {
    title: '自主系统责任险',
    text: '保险公司准备为自主系统承保。大客户希望供应商先出资设立赔付基金，研究机构建议先公开事故记录。',
    options: [
      { name: '出资设立基金', detail: '资金 −85M，治理 +8，全领域品牌 +7', cash: -85, civic: 8, brand: 7 },
      { name: '开放事故数据库', detail: '生态 +5，治理 +3', eco: 5, civic: 3 },
      { name: '协助风险建模', detail: '资金 +16M，科研 +7', cash: 16, science: 7 },
    ],
  },
  {
    title: '国际开源基金会改组',
    text: '原赞助方退出，基础软件的维护经费出现缺口。基金会邀请成员出资，也接受工程团队接手维护。',
    options: [
      { name: '接替主要赞助方', detail: '资金 −100M，生态 +10，声誉 +5', cash: -100, eco: 10, rep: 5 },
      { name: '接手关键模块', detail: '科研 −8，生态 +6，治理 +3', science: -8, eco: 6, civic: 3 },
      { name: '参与技术评审', detail: '科研 +10，声誉 +2', science: 10, rep: 2 },
    ],
  },
  {
    title: '行业标准专利拍卖',
    text: '一批核心专利即将拍卖。买下后可以开放授权，也可以交给行业联盟统一谈判。',
    options: [
      { name: '买下并免费授权', detail: '资金 −120M，生态 +9，治理 +5', cash: -120, eco: 9, civic: 5 },
      { name: '联合谈判', detail: '治理 +4，科研 +8', civic: 4, science: 8 },
      { name: '提供专利评估', detail: '资金 +25M', cash: 25 },
    ],
  },
  {
    title: '多地电网限制高峰用电',
    text: '临近用电高峰，电网邀请算力企业为居民腾出容量。可以出资调度异地机房，也可以公开节能方案。',
    options: [
      { name: '资助跨区调度', detail: '资金 −75M，治理 +7，声誉 +6', cash: -75, civic: 7, rep: 6 },
      { name: '开源节能方案', detail: '生态 +5，科研 +8', eco: 5, science: 8 },
      { name: '接受错峰补贴', detail: '资金 +24M', cash: 24 },
    ],
  },
]
