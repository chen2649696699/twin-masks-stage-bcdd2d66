// The clock starts just before step 0. Fighters stay A and B even when A stands on the right.
export const LAST = 12
export const MOVE = Object.freeze({
  Q: { startup: 3, min: 1, max: 2, damage: 2, length: 17 },
  H: { startup: 5, min: 2, max: 4, damage: 3, length: 25 },
  P: { startup: 0, length: 19 },
  hurt: { length: 17 }, counter: { length: 13 }, fall: { length: Infinity }
})
export const BUTTONS = ['-', 'L', 'R', 'Q', 'H', 'P']
export const empty = () => ['-', '-']
const within = (x, a, b) => Number.isInteger(x) && x >= a && x <= b
const fighter = (x, hp) => ({ x, hp, max: hp, act: '', age: 0, stride: 0, dx: 0, result: '' })

export function initial({ a = 4, b = 8, hpA = 9, hpB = 9 } = {}) {
  if (!within(a, 0, LAST) || !within(b, 0, LAST) || a === b ||
      !within(hpA, 1, 12) || !within(hpB, 1, 12)) throw new RangeError('invalid start')
  return { t: -1, clock: -1, p: [fighter(a, hpA), fighter(b, hpB)], stop: 0,
    input: empty(), accepted: empty(), guard: [false, false], reach: [null, null],
    event: null, last: null, end: '' }
}

// Advance the pose BEFORE accepting an edge. On a new move its age is therefore exactly zero.
function advance(old) {
  const p = { ...old, stride: Math.max(0, old.stride - 1) }
  if (!p.stride) p.dx = 0
  if (old.act && ++p.age >= MOVE[old.act].length) Object.assign(p, { act: '', age: 0, result: '' })
  return p
}

export const ready = (s, i) => !s.end && !s.stop && !advance(s.p[i]).act
export const guarding = p => p.act === 'P' && p.age < 3
export function reach(p, facing) {
  const m = MOVE[p.act]
  if (!m?.damage || p.age > m.startup) return null
  const x1 = p.x + facing * m.min, x2 = p.x + facing * m.max
  return { lo: Math.min(x1,x2), hi: Math.max(x1,x2), live: p.age === m.startup, act: p.act }
}

function place(p, input, accepted) {
  const to = p.map((f, i) => {
    if (f.act) return f.x
    const key = input[i]
    if (['Q','H','P'].includes(key)) {
      accepted[i] = key
      Object.assign(f, { act: key, age: 0, result: '' })
      return f.x
    }
    const x = f.x + (key === 'L' ? -1 : key === 'R' ? 1 : 0)
    return !f.stride && within(x, 0, LAST) ? x : f.x
  })
  // Equal targets, or swapping adjacent cells, reject the movement of both parties.
  if ((to[1]-to[0]) * (p[1].x-p[0].x) <= 0) return
  for (const [i,f] of p.entries()) {
    if (f.x === to[i]) continue
    accepted[i] = input[i]
    Object.assign(f, { dx: to[i]-f.x, x: to[i], stride: 8 })
  }
}

// Phaser's Rectangle.Contains includes both edges. Put edges BETWEEN grid centres.
export function box(zone) {
  return { x: zone.lo - 0.25, y: -0.25, width: zone.hi - zone.lo + 0.5, height: 0.5 }
}

export function makeReferee(contains) {
  if (typeof contains !== 'function') throw new TypeError('Phaser rectangle test required')
  return function step(prev, input = empty()) {
    if (!Array.isArray(input) || input.length !== 2 ||
        !BUTTONS.includes(input[0]) || !BUTTONS.includes(input[1])) throw new TypeError('invalid pair')
    // Contact overlays belong only to the judged frame, never to a later freeze or KO.
    const s = { ...prev, t: prev.t + 1, input: [...input], accepted: empty(), event: null,
      guard: [false,false], reach: [null,null] }
    if (prev.stop) return { ...s, stop: prev.stop - 1 } // never queue a rejected command
    if (prev.end) return s
    s.clock++
    const p = s.p = prev.p.map(advance)
    place(p, input, s.accepted)
    s.guard = p.map(guarding)
    s.reach = p.map((f,i) => reach(f, Math.sign(p[1-i].x - f.x)))
    const hits = s.reach.map((zone,i) =>
      zone?.live && contains(box(zone), p[1-i].x, 0) ? MOVE[zone.act].damage : 0)
    for (const [i,zone] of s.reach.entries()) {
      if (zone?.live) p[i].result = hits[i] ? 'contact' : 'miss'
      if (p[i].act === 'P' && p[i].age === 3) p[i].result = 'miss'
    }
    if (!hits[0] && !hits[1]) return s

    const parry = s.guard.findIndex((on,i) => on && hits[1-i])
    const damage = [hits[1], hits[0]]
    if (parry >= 0) { damage[parry] = 0; damage[1-parry] = 2 }
    const kind = parry >= 0 ? 'riposte' : hits[0] && hits[1] ? 'trade' : 'hit'
    // Save the attack snapshot before replacing interrupted poses.
    s.last = s.event = { t: s.t, kind, damage, parry, poses: p.map(f => ({ ...f })) }
    for (const [i,f] of p.entries()) {
      f.hp = Math.max(0, f.hp - damage[i])
      if (damage[i] || i === parry) Object.assign(f, {
        act: i === parry ? 'counter' : f.hp ? 'hurt' : 'fall',
        age: 0, stride: 0, dx: 0, result: kind
      })
    }
    s.stop = 4
    if (!p[0].hp || !p[1].hp) s.end = p[0].hp ? 'A' : p[1].hp ? 'B' : 'draw'
    return s
  }
}

// 3,000 ticks/ms represents 30, 60 and 120 Hz exactly. One 60 Hz step costs
// 50,000 ticks. Store eighths of a tick so that changing speed preserves phase.
const STEP = 50000, SUB = 8, MAX_CATCH_UP = 3
export class BeatClock {
  constructor() { this.reset() }
  reset() { this.last = null; this.credit = 0 }
  tick(ms, run, divisor = 1) {
    const now = Math.round(ms * 3000)
    if (!Number.isSafeInteger(now) || ![1,2,4,8].includes(divisor)) throw new RangeError('clock')
    if (this.last === null || now < this.last) {
      this.last = now
      this.credit = 0
      return
    }
    // Discard time beyond a stall instead of spending a whole warning in one paint.
    this.credit += Math.min(now - this.last, MAX_CATCH_UP * STEP) * (SUB / divisor)
    this.last = now
    const cost = STEP * SUB
    while (this.credit >= cost) {
      this.credit -= cost
      if (run() === false) { this.credit = 0; break }
    }
  }
}
