// 短促的程序化交互音。高度、节奏区分计划、撤回、发布与本轮结算。
export type Cue =
  'tap' | 'back' | 'place' | 'launch' | 'research' | 'end' | 'begin' | 'win' | 'warn' | 'next' | 'message' | 'era' | 'premiere'
const tones: Record<Cue, number[]> = {
  tap: [620],
  back: [493, 370],
  place: [440, 660],
  launch: [330, 494, 660, 831],
  premiere: [196, 294, 392, 494, 587, 784, 988],
  research: [587, 880, 1175],
  end: [370, 494, 554, 740],
  begin: [294, 440, 554, 660, 880],
  win: [294, 370, 440, 587, 740, 880, 1175],
  warn: [277, 220],
  next: [523, 659, 784],
  message: [740, 988],
  era: [220, 330, 415, 494, 660, 830],
}
let audio: AudioContext | undefined,
  level = 0.42
export function volume(n: number) {
  level = n / 100
}
export function play(cue: Cue = 'tap') {
  if (level <= 0 || !window.AudioContext) return
  audio ??= new AudioContext()
  const ctx = audio
  if (ctx.state === 'suspended') void ctx.resume()
  const local = tones[cue],
    long = local.length > 3
  local.forEach((hz, i) => {
    const start = ctx.currentTime + i * (long ? 0.095 : 0.055),
      end = start + (long ? 0.48 : cue === 'tap' ? 0.077 : 0.23)
    const signal = ctx.createOscillator(),
      gain = ctx.createGain()
    signal.type = cue === 'tap' || cue === 'warn' ? 'triangle' : 'sine'
    signal.frequency.value = hz
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime((long ? 0.18 : cue === 'tap' ? 0.1 : 0.15) * level, start + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    signal.connect(gain)
    gain.connect(ctx.destination)
    signal.start(start)
    signal.stop(end + 0.01)
  })
}
