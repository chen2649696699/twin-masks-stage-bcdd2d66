import { initial, ready, LAST } from './engine.mjs'

export const PRESETS = {
  trade: { a:5, b:7, hpA:4, hpB:4, moveA:'Q', moveB:'H', atA:6, atB:4 },
  reach: { a:4, b:7, hpA:4, hpB:4, moveA:'Q', moveB:'H', atA:6, atB:4 },
  draw:  { a:5, b:7, hpA:2, hpB:2, moveA:'Q', moveB:'H', atA:6, atB:4 },
  last:  { a:5, b:7, hpA:4, hpB:4, moveA:'Q', moveB:'P', atA:6, atB:7 },
  early: { a:5, b:7, hpA:4, hpB:4, moveA:'Q', moveB:'P', atA:6, atB:6 }
}
export function train(step, spec) {
  let state = initial(spec)
  const frames = []
  for (const k of ['A','B']) {
    const t = spec['at'+k]
    if (!Number.isInteger(t) || t<0 || t>60 || !['Q','H','P','-'].includes(spec['move'+k]))
      throw new RangeError('invalid schedule')
  }
  const until = Math.max(spec.atA, spec.atB) + 32
  for (let t=0; t<=until; t++) {
    const keys = [t===spec.atA ? spec.moveA : '-', t===spec.atB ? spec.moveB : '-']
    state = step(state,keys)
    frames.push(state)
  }
  return frames
}

export const goalName = { trade:'同帧互击', riposte:'末帧防反' }
export class Mirror {
  constructor(step, side=1, target='') {
    if (!(side===1 && target==='' || side===-1 && ['trade','riposte'].includes(target)))
      throw new RangeError('choose a first-act solution before switching sides')
    this.step=step
    this.side=side
    this.target=target
    this.start={a:6-side*2,b:6+side,hpA:4,hpB:4}
    this.state=initial(this.start)
    this.frames=[]
    this.result=null
  }
  get inward() { return this.side===1 ? 'R' : 'L' }
  get next() { return this.state.t+1 }
  beat(key) {
    if (this.result || !(this.next===0 ? ['L','R','-'] : ['-','Q','H','P']).includes(key)) return false
    const pressed=this.next
    const append=k=>{
      this.state=this.step(this.state,[k,this.next===4?'H':'-'])
      this.frames.push(this.state)
    }
    append(key)
    if (!(pressed>0 && key!=='-') && pressed<9) return true
    // Finish late moves and four frozen steps even on a nonlethal hit.
    while (this.next<=Math.max(14,pressed+5) || this.state.stop) append('-')
    const first=this.frames[0].accepted[0]
    const event=this.state.last
    const kind=event?.kind
    let reason=''
    if (first!==this.inward) reason='起步方向不对。先向对手走一格，站在相距两格的位置。'
    else if (kind==='riposte' && pressed!==7) reason='接住了，但窗口还没到末帧。试试第 7 步亮相。'
    else if (kind==='trade' && key==='H') reason='两根长棍同时命中了。互击路线要用快手，第 6 步按 Q。'
    else if (!(event?.t===9 && (kind==='trade' && pressed===6 && key==='Q' ||
        kind==='riposte' && pressed===7 && key==='P'))) {
      reason=key==='Q' ? (pressed<6?'快手抢早了，单中不算互击。第 6 步再出。':'慢了一拍。快手从出招到命中需要三步。')
        :key==='P'?'架势已收。亮相只持续三步，包含按下当步。':'看清长棍落点，再用快手互击或亮相防反。'
    } else if (this.target && kind!==this.target) reason='招式有效，但没复现上幕的「'+goalName[this.target]+'」。'
    this.result={ok:!reason, reason, kind:kind||'dry', pressed, key}
    return true
  }
  retry() { return new Mirror(this.step,this.side,this.target) }
  flip() {
    if (this.side!==1 || !this.result?.ok) throw new Error('first act incomplete')
    return new Mirror(this.step,-1,this.result.kind)
  }
}

export const ROUND_STEPS=60*60
// A replay can keep the remaining frozen poses after the bell. They cost no match time.
export const roundCount=frames=>Math.min(frames,ROUND_STEPS)
export const opening={a:4,b:8,hpA:9,hpB:9}
export function fightStep(step,s,pair) {
  const after=step(s,pair)
  if (after.t+1>=ROUND_STEPS && !after.end) {
    const d=after.p[0].hp-after.p[1].hp
    return {...after, timed:true, end:d>0?'A':d<0?'B':'draw'}
  }
  return after
}
export function verdict(s) {
  return s.end==='A'?'甲胜':s.end==='B'?'乙胜':s.end==='draw'?'平局':''
}

// Opponent only sees the previous snapshot. A public wind-up can be punished or stepped out of.
export class Rival {
  constructor() {
    this.plan=null
    this.pattern=0
    this.rest=16
    this.replyTo=null
  }
  choose(s) {
    const actor=s.p[1], who=s.p[0]
    if (s.end || s.stop || !ready(s,1)) return '-'
    if (this.plan) {
      if (s.t+1 < this.plan.due) return '-'
      const cmd=this.plan.key
      this.plan=null
      this.rest=9
      return cmd
    }
    if (this.rest>0) { this.rest--;return '-' }
    const d=Math.abs(actor.x-who.x), face=actor.x>who.x?'L':'R'
    // The next step decrements stride before accepting a move. Don't spend a
    // movement turn early. Attacks may still start before the next legal step.
    const canWalk=actor.stride<=1
    if (d>4) return canWalk?face:'-'
    const count=this.pattern
    const advance=count%6===1 && d>1
    const retreat=count%8===6 && d<3 && actor.x>0 && actor.x<LAST
    if ((advance || retreat) && !canWalk) return '-'
    this.pattern++
    if (advance || retreat) {
      this.rest=10
      return advance?face:face==='L'?'R':'L'
    }
    const key=count%5===3?'P':d===1?'Q':d>2?'H':count%3===2?'Q':'H'
    const wait=key==='H'?35:key==='Q'?25:20
    this.plan={key,due:s.t+1+wait}
    return '-'
  }
  after(state) {
    if (state.event || state.end) this.plan=null
    if (state.event) {
      this.replyTo=null
      if (state.event.damage[1]) {
        this.rest=3
        this.pattern++
        if (state.event.kind==='hit') this.replyTo=state.event.poses[0].act
      }
    }
    // A clean hit teaches the rival ONE rhythm. It publicly commits to a parry
    // on the earliest possible repeat of that same attack. Delaying beats it.
    if (this.replyTo && !state.stop && !state.end) {
      const interval=this.replyTo==='Q'?17:25
      this.plan={key:'P',due:state.t+interval}
      this.replyTo=null
    }
    return this.plan?{...this.plan}:null
  }
}
