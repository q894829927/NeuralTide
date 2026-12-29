import { useState } from 'react'
import { Check, CheckCircle2, ShieldCheck } from 'lucide-react'
import { Act, Jump, useGame } from './game'
import { mark, Field, Bar, Scene, Link, Tooltip, Empty } from './common'
import { AGI_STAGE } from '../game/history'
import { era, frontGoal, researchEffort } from '../game/industry'
import { TRIALS, TRIAL_COST, testsComplete, trialInfo, auditInfo } from '../game/future'
import { maxBy, range } from '../game/math'
import { COLORS, SECTORS } from '../game/catalog'
import type { Model } from '../game/types'

export function Certificate({ m }: { m: Model }) {
  const { g, me } = useGame()
  const { required, cost, renewal, privateAudit, points } = auditInfo(g, me, m)
  return (
    <div className="stack tight certification">
      <div className="flow tight">
        <ShieldCheck size={17} />
        <Tooltip title="可靠性认证规则"
          label={'可靠性认证' + (!m.certified && renewal ? ' · 复审半价' : !m.certified && privateAudit ? ' · 私有部署半价' : '')}>
          可靠性达标后即可申请认证。{!m.certified && `通过认证时，你获得 ${points} 点治理分和 1 点声誉。`}已认证的版本不会发生发布事故，投标评分提高 3 分。使用该版本的客户每轮都会为你带来治理分。
        </Tooltip>
        {m.certified ? (
          <span className="mint inline">
            <CheckCircle2 size={15} />
            已认证
          </span>
        ) : (
          <small>
            可靠性 {m.stat[4]} / {required}
          </small>
        )}
      </div>
      {!m.certified && <Act a={{ kind: 'audit', sector: m.sector }}>申请可靠性认证　{cost}M</Act>}
    </div>
  )
}
function Test({ test }: { test: number }) {
  const { g, me, orders } = useGame()
  const t = TRIALS[test],
    models = me.models,
    proof = me.proofs.find((p) => p.test === test),
    planned = orders.some((a) => a.kind === 'trial' && a.test === test)
  const [selected, pick] = useState(-1)
  const model = models.find((m) => m.sector === selected) ??
    maxBy(models.filter((m) => m.provider === undefined), t.value) ?? models[0]
  const { value, required, reason } = trialInfo(g, me, test, model)
  const hosted = model?.provider !== undefined
  const leaders = g.companies.filter((c) => c.proofs.some((p) => p.test === test))
  const color = COLORS[[0, 2, 4][test]]
  return (
    <section className="panel stack test-card" style={mark(color)}>
      <div className="test-art"><Scene id={8 + test} era /></div>
      <div className="spread">
        <h3>{t.name}</h3>
        <Tooltip title={t.name + ' · 计分规则'} label="计分规则">
          {t.desc}<br />{t.formula}
        </Tooltip>
      </div>
      {proof ? (
        <div className="note">
          <h4 className="mint inline">
            <Check size={16} />
            {planned ? '已加入计划' : '已通过'} · {proof.value} 分
          </h4>
          <p>{proof.model}</p>
        </div>
      ) : (
        <>
          {model && (
            <Field
              label="送测产品"
              value={model.sector}
              options={models.map((m) => [m.sector, m.name + ' · ' + SECTORS[m.sector].short +
                (m.provider !== undefined ? ' · 托管' : '')])}
              set={pick}
            />
          )}
          <div className="stack tight" aria-live="polite">
            <div className="spread trial-score">
              <b>{model && !hosted ? value + ' / ' : '要求 '}{required} 分</b>
              {model && <small className={reason ? 'amber' : 'mint'}>{reason || '达标'}</small>}
            </div>
            {model && !hosted && <Bar value={value} max={required} color={color} />}
          </div>
          {!model || hosted ? (
            <Jump to="model">设计自有模型</Jump>
          ) : value < required ? (
            <Jump to="model" tab="editor" index={model.sector}>迭代{SECTORS[model.sector].name}产品</Jump>
          ) : (
            <Act primary a={{ kind: 'trial', test, sector: model.sector }}>
              提交试验　{TRIAL_COST}M
            </Act>
          )}
        </>
      )}
      {leaders.length > 0 && <small>已通过 · {leaders.map((c) => c.name).join('、')}</small>}
    </section>
  )
}
export const frontierUnlock = '第 ' + (AGI_STAGE - 1) + ' 次变革解锁'
export function FrontierGate({ papers = false }: { papers?: boolean }) {
  const { g } = useGame()
  return (
    <Empty title={frontierUnlock} detail={papers
      ? '通过对应的 AGI 试验，掌握相关分支第 8 阶技术后，可选择内部应用或公开成果。'
      : '用自研的在售模型参加 AGI 试验。全行业合计通过 3 项试验，就能满足下一次变革的试验要求。'}>
      <Jump to="industry" tab="race">时代变革 {era(g)} / {AGI_STAGE - 1}</Jump>
    </Empty>
  )
}
export function Trials() {
  const { g, original } = useGame(),
    stage = era(g),
    completed = testsComplete(g)
  const { target, earliest } = frontGoal(g),
    progress = Math.max(...range(3).map((i) => researchEffort(g, i)))
  return (
    <div className="stack trial-page">
      <div className="spread trial-heading">
        <div className="inline">
          <h3>{stage === AGI_STAGE ? 'AGI 时代已开启' : '通往通用人工智能'}</h3>
          <Tooltip title="AGI 试验规则" label="试验规则">
            每家公司每轮可用一款自有在售模型参加一项试验。标准随世界种子和前 6 次变革而变化。
            你每通过一项试验，就能获得 5 点技术分、2 点治理分和 2 点声誉。进入 AGI 时代前，你对相应研究方向的贡献还会增加 18 点。
            {stage === AGI_STAGE - 1 && <>全行业合计通过 3 项试验，且至少一个研究方向达标后，最早可在 {earliest} 年进入 AGI 时代。</>}
          </Tooltip>
        </div>
        {stage === AGI_STAGE - 1 && (
          <Jump to="industry" tab="race">前沿进度 {progress} / {target}</Jump>
        )}
        <b className="nowrap mint">
          行业 {completed} / 3　我方 {original.proofs.length} / 3
        </b>
      </div>
      <div className="cols three test-cards">
        {TRIALS.map((_, j) => (
          <Test key={j} test={j} />
        ))}
      </div>
      <div className="spread">
        <Link href="https://deepmind.google/research/publications/66938/">设计参考 · 通用智能的能力与自主性</Link>
        <Jump to="victory">胜利条件</Jump>
      </div>
    </div>
  )
}
