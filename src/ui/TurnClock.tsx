import { createContext, useContext, useEffect, useState } from 'react'
import { Timer } from 'lucide-react'
export const TimeLimit = createContext(0)
// 收到主机的剩余时长后用本地单调时钟显示，不要求几台电脑的系统时间一致。
export function TurnClock() {
  const end = useContext(TimeLimit)
  const [now, sync] = useState(() => performance.now())
  useEffect(() => {
    if (!end) return
    sync(performance.now())
    const update = window.setInterval(() => sync(performance.now()), 250)
    return () => window.clearInterval(update)
  }, [end])
  if (!end) return null
  const left = Math.max(0, Math.ceil((end - now) / 1000))
  return (
    <span
      role="timer"
      className={'turn-clock mono ' + (left <= 15 ? 'danger' : 'amber')}
      title="已有玩家提交。倒计时结束后，电脑会替尚未提交的玩家安排本轮行动"
    >
      <Timer size={14} />
      {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
    </span>
  )
}
