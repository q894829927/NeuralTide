import { useState } from 'react'
import { ArrowRight, Check, CheckCircle2, ShieldCheck } from 'lucide-react'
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
          {!m.certified && '治理 +' + points + '，声誉 +1。'}可靠性达标后可申请认证。通过认证后，该版本不会发生发布事故，投标评分 +3。认证产品的用户每轮贡献治理分。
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
  const { g, me, go } = useGame()
  const t = TRIALS[test],
    models = me.models,
    proof = me.proofs.find((p) => p.test === test)
  const [selected, pick] = useState(-1)
  const model = models.find((m) => m.sector === selected) ?? maxBy(models, t.value)
  const { value, required } = trialInfo(g, me, test, model)
  const leaders = g.companies.filter((c) => c.proofs.some((p) => p.test === test))
  const color = COLORS[[0, 2, 4][test]]
  return (
    <section className="panel stack test-card" style={mark(color)}>
      <Scene id={8 + test} era />
      <div className="spread">
        <h3>{t.name}</h3>
        <span className={'pill ' + (leaders.length ? 'mint' : '')}>
          {leaders.length ? '行业已通过' : '待验证'}
        </span>
      </div>
      <small>{t.desc}</small>
      <div className="test-formula">{t.formula}</div>
      {proof ? (
        <div className="note">
          <h4 className="mint inline">
            <Check size={16} />
            已通过 · {proof.value} 分
          </h4>
          <p>{proof.model}</p>
        </div>
      ) : (
        <>
          {model ? (
            <Field
              label="送测产品"
              value={model.sector}
              options={models.map((m) => [m.sector, m.name + ' · ' + SECTORS[m.sector].short])}
              set={pick}
            />
          ) : (
            <Jump to="model">设计模型</Jump>
          )}
          <div className="stack tight">
            <div className="spread">
              <b className="color">{value} 分</b>
              <small>要求 {required}</small>
            </div>
            <Bar value={value} max={required} color={color} />
          </div>
          {model && (
            <button className="link" onClick={() => go('model', 'editor', model.sector)}>
              迭代{SECTORS[model.sector].name}产品 <ArrowRight size={14} />
            </button>
          )}
          <Act primary a={{ kind: 'trial', test, sector: model?.sector ?? -1 }}>
            提交试验　{TRIAL_COST}M
          </Act>
        </>
      )}
      <small>
        {leaders.length ? '已通过试验的公司　' + leaders.map((c) => c.name).join('、') : '尚无公司提交有效成绩'}
      </small>
    </section>
  )
}
export const frontierUnlock = '第 ' + (AGI_STAGE - 1) + ' 次变革解锁'
export function FrontierGate({ papers = false }: { papers?: boolean }) {
  const { g } = useGame()
  return (
    <Empty title={frontierUnlock} detail={papers
      ? '通过对应的 AGI 试验，掌握相关分支第 8 阶技术后，可选择内部应用或公开成果。'
      : '用在售模型参加 AGI 试验。全行业共同通过 3 项试验，推进下一次变革。'}>
      <Jump to="industry" tab="race">时代变革 {era(g)} / {AGI_STAGE - 1}</Jump>
    </Empty>
  )
}
export function Trials() {
  const { g, me } = useGame(),
    stage = era(g),
    completed = testsComplete(g)
  const { target, earliest } = frontGoal(g),
    progress = Math.max(...range(3).map((i) => researchEffort(g, i)))
  return (
    <div className="stack">
      <div className="spread">
        <div>
          <h3>{stage === AGI_STAGE ? 'AGI 时代已开启' : '通往通用人工智能'}</h3>
          <p className="fine">
            第 6 次变革后，每家公司每轮可参加一项试验。三项试验可由不同公司分别通过，也可由同一家公司全部通过。
          </p>
        </div>
        <b className="nowrap mint">
          行业 {completed} / 3　我方 {me.proofs.length} / 3
        </b>
      </div>
      {stage === AGI_STAGE - 1 && (
        <div className="inset spread">
          <span>三项试验全部通过且至少一个研究方向达标后，最早可在 {earliest} 年进入 AGI 时代。</span>
          <Jump to="industry">
            前沿进度 {progress} / {target}
          </Jump>
        </div>
      )}
      <div className="cols three test-cards">
        {TRIALS.map((_, j) => (
          <Test key={j} test={j} />
        ))}
      </div>
      <p className="fine">
        本公司每通过一项试验，技术 +5、治理 +2、声誉 +2。进入 AGI 时代前，还会为对应研究方向贡献 18
        点进度。试验标准随世界种子和前 6 次技术变革而变化。
      </p>
      <div className="spread">
        <Link href="https://deepmind.google/research/publications/66938/">设计参考 · 通用智能的能力与自主性</Link>
        <Jump to="victory">胜利条件</Jump>
      </div>
    </div>
  )
}
