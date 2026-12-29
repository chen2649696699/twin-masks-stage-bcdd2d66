import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import hit from '../vendor/Contains.cjs'
import { makeReferee, initial, BeatClock, ready } from '../final/engine.mjs'
import { PRESETS, train, Mirror, Rival, opening, fightStep, ROUND_STEPS, roundCount } from '../final/modes.mjs'
import { grid } from './grid.mjs'
const step=makeReferee(hit)
const life=s=>s.p.map(f=>f.hp)
const pos=s=>s.p.map(f=>f.x)
const base=JSON.parse(readFileSync(new URL('../fixtures/exchanges.json',import.meta.url)))
const entry=(s)=>[s.t,...life(s),s.event.kind]
export const compact=s=>[s.t,s.clock,...s.input,...s.accepted,...pos(s),...life(s),
  ...s.p.map(p=>[p.act,p.age,p.stride,p.result]),s.event?.kind||'-',s.stop,s.end]
function exchanges() {
  const out={}
  assert.equal(base.length,7)
  for (const row of base) {
    const spec={...PRESETS[row.preset],...row.change}
    const all=train(step,spec), events=all.filter(s=>s.event)
    assert.equal(events.length,row.event[0]===-1?0:1,row.id)
    const actual=events.length?entry(events[0]):[-1,...life(all.at(-1)),'dry']
    assert.deepEqual(actual,row.event,row.id)
    assert.deepEqual(life(all.at(-1)),row.event.slice(1,3),row.id)
    if (row.id==='T2c') assert.equal(events[0].event.poses[1].age,0,'T2c')
    if (row.id==='T2d') {
      assert.ok(all.every(s=>s.p.every(f=>f.hp===4)&&!s.stop),'T2d')
      assert.equal(all[10].p[1].result,'miss','T2d')
    }
    if (row.preset==='draw') assert.equal(all.at(-1).end,'draw')
    out[row.id]={initial:spec,actual,frames:all.slice(0,15).map(compact)}
  }
  const seq=train(step,PRESETS.trade)
  assert.deepEqual(seq.slice(8,15).map(s=>s.stop),[0,4,3,2,1,0,0],'R3/T3 freeze')
  assert.deepEqual(seq.slice(8,15).map(s=>s.clock),[8,9,9,9,9,9,10])
  let st=seq[9]
  assert.deepEqual(st.event.poses.map(p=>[p.act,p.age]),[['Q',3],['H',5]])
  for (const key of ['R','Q','H','P']) {
    st=step(st,[key,'L'])
    assert.deepEqual(st.p,seq[9].p)
    assert.deepEqual(st.accepted,['-','-'])
    assert.equal(st.event,null)
  }
  assert.deepEqual(step(st),seq[14])
  assert.deepEqual(seq[14].p.map(f=>f.age),[1,1])
  assert.equal(seq[9].p[0].age,0,'immutable capture')
  for (let t=7;t<=9;t++) {
    const s=train(step,{...PRESETS.last,atB:t})[9]
    assert.equal(s.event.kind,'riposte')
    assert.equal(s.event.poses[1].age,9-t)
  }
  assert.equal(train(step,PRESETS.early)[9].guard[1],false)
  assert.equal(train(step,{...PRESETS.trade,atB:6}).filter(s=>s.event).length,1)
  assert.equal(train(step,{...PRESETS.trade,atB:6})[9].p[1].act,'hurt')
  for (const a of [0,12]) {
    const f=train(step,{...PRESETS.trade,a,b:a===0?1:11})
    assert.deepEqual(life(f[9]),[4,2],'H blind spot')
    assert.equal(f[9].event.poses[1].result,'miss')
  }
  const idle=initial({a:0,b:12})
  assert.deepEqual(pos(step(idle,['L','R'])),[0,12])
  for (const [a,b] of [[4,6],[4,5],[8,6],[8,7]]) {
    const dir=a<b?['R','L']:['L','R']
    assert.deepEqual(pos(step(initial({a,b}),dir)),[a,b])
  }
  assert.deepEqual(pos(step(initial({a:1,b:2}),['R','R'])),[2,3])
  assert.throws(()=>initial({a:3,b:3}),RangeError)
  assert.throws(()=>step(idle,['Q','?']),TypeError)
  assert.throws(()=>train(step,{...PRESETS.trade,atA:-1}),RangeError)
  return out
}

export function practice(m,at,key,first=m.inward) {
  assert.ok(m.beat(first))
  while (m.next<at && !m.result) assert.ok(m.beat('-'))
  assert.ok(m.beat(key))
  assert.ok(m.result)
  let s=initial(m.start)
  for (const f of m.frames) { s=step(s,f.input);assert.deepEqual(s,f) }
  assert.equal(m.beat('Q'),false)
  return m.result
}
function mirrorProof() {
  const rows=[]
  for (const [key,t,kind] of [['P',7,'riposte'],['Q',6,'trade']]) {
    const a=new Mirror(step)
    assert.equal(a.beat('Q'),false)
    assert.ok(practice(a,t,key).ok)
    assert.equal(a.result.kind,kind)
    const b=a.flip()
    assert.equal(b.inward,'L','R6/T6 direction')
    assert.equal(practice(b,t,key,'R').ok,false)
    const other=b.retry()
    assert.equal(practice(other,key==='P'?6:7,key==='P'?'Q':'P').ok,false)
    const right=b.retry()
    assert.equal(right.next,0)
    assert.equal(right.target,kind)
    assert.ok(practice(right,t,key).ok)
    assert.deepEqual(right.frames.map(s=>life(s)),a.frames.map(s=>life(s)))
    for (const m of [a,right]) rows.push({side:m.side,solution:m.result.kind,frames:m.frames.map(compact)})
  }
  for (const at of [8,9]) {
    const demo=new Mirror(step)
    assert.equal(practice(demo,at,'P').ok,false)
    assert.equal(demo.state.last.kind,'riposte')
    assert.deepEqual(life(demo.state),[4,2])
    assert.throws(()=>demo.flip())
  }
  for (const first of ['L','-']) {
    const m=new Mirror(step)
    assert.equal(practice(m,7,'P',first).ok,false)
    assert.equal(m.state.last.kind,'riposte')
  }
  for (const first of ['L','R','-']) for (let at=1;at<10;at++) for (const k of 'QHP') {
    assert.equal(practice(new Mirror(step),at,k,first).ok,
      first==='R' && ((k==='Q'&&at===6)||(k==='P'&&at===7)))
  }
  assert.match(practice(new Mirror(step),4,'H').reason,/长棍.*快手/)
  const noMove=new Mirror(step)
  for(let t=0;t<=9;t++) noMove.beat('-')
  assert.equal(noMove.result.ok,false)
  return rows
}

function runAt(rate) {
  const clock=new BeatClock(), bot=new Rival(), states=[], plans=[]
  let s=initial(opening), read=null
  for (let i=0;i<=rate*60+rate;i++) {
    clock.tick(i*1000/rate,()=>{
      if(s.end && !s.stop) return false
      const key=bot.choose(s)
      // Only decide based on the previously telegraphed move and its expected impact.
      let own='-'
      if (key!=='-' && 'QHP'.includes(key)) {
        assert.equal(read.key,key)
        assert.equal(read.due,s.t+1)
        assert.ok(read.due-read.first>=15)
      }
      if (read && read.due===s.t+1 && key==='P') own='-'
      if (read && read.due===s.t+1 && key==='Q') own='Q'
      if (!read && !s.stop && ready(s,0) && Math.abs(s.p[1].x-s.p[0].x)>4) own='R'
      if (s.t>=0 && plans.includes(s.t+1)) own='P'
      s=fightStep(step,s,[own,key])
      const plan=bot.after(s)
      if (plan && !read) {
        read={...plan,first:s.t}
        if (plan.key==='H') plans.push(plan.due+3)
      }
      if (!plan) read=null
      states.push(s)
    })
    if (s.end && !s.stop) break
  }
  assert.ok(s.end && !s.stop)
  assert.ok(states.some(f=>f.event))
  return states
}
function cadence() {
  const master=runAt(60), brief=master.map(compact)
  for (const hz of [30,120]) assert.deepEqual(runAt(hz),master,'R5/T5 '+hz)
  let s=initial(opening)
  for (const f of master) {
    s=fightStep(step,s,f.input)
    assert.deepEqual(s,f)
  }
  for (const hz of [30,60,120]) {
    const c=new BeatClock()
    let n=0
    for (let i=0;i<=hz*60;i++) c.tick(i*1000/hz,()=>{n++})
    assert.equal(n,3600)
    c.reset(); c.tick(180000,()=>{n++})
    assert.equal(n,3600)
  }
  const bot=new Rival()
  let x=initial(opening)
  for(let i=0;i<17;i++) x=step(x,['-',bot.choose(x)])
  assert.equal(bot.plan.key,'H')
  for(let i=0;i<6;i++) {
    x=step(x,[!i?'H':'-',bot.choose(x)])
    bot.after(x)
  }
  assert.equal(bot.plan,null)
  assert.equal(ready(x,1),false)
  assert.equal(x.event.kind,'hit')
  let timeout=initial(opening)
  for (let t=0;t<ROUND_STEPS;t++) timeout=fightStep(step,timeout,['-','-'])
  assert.ok(timeout.timed && timeout.end==='draw')
  return {hz:[30,60,120],steps:brief.length,outcome:s.end,events:master.filter(x=>x.event).map(entry),
    input:master.flatMap(x=>x.input.join('')==='--'?[]:[[x.t,...x.input]]), frames:brief}
}
function repeatCounter() {
  for (const [own,from,at] of [['H',4,34],['Q',6,24],['Q',7,24]]) {
    for (const delay of [0,3]) {
      const bot=new Rival()
      let s=initial({...opening,a:from}), announced=null
      for(let t=0;t<=at+delay;t++) {
        const fire=t===0 || t===at+delay-(own==='Q'?3:5)
        s=fightStep(step,s,[fire?own:'-',bot.choose(s)])
        const plan=bot.after(s)
        if (plan?.key==='P' && !announced) announced={t,due:plan.due}
      }
      assert.ok(announced && announced.due-announced.t>=15)
      assert.equal(s.event?.kind,delay===0?'riposte':'hit')
      assert.equal(s.p[0].hp,delay===0?7:9)
    }
  }
}
function clockChecks() {
  function steps(times) {
    const c=new BeatClock()
    return times.map(([ms,speed])=>{
      let count=0
      c.tick(ms,()=>{count++},speed)
      return count
    })
  }
  for (const hz of [30,60,120]) {
    const out=steps(Array.from({length:hz*60+1},(_,i)=>[i*1000/hz]))
    assert.ok(out.every((n,i)=>n===(i?Math.floor(i*60/hz)-Math.floor((i-1)*60/hz):0)))
  }
  for (const delay of [300,1000,60000])
    assert.deepEqual(steps([[0],[delay],[delay+1000/60]]),[0,3,1])
  assert.deepEqual(steps([[0,8],[125,8],[141.667,1]]),[0,0,1])
  // Switch from 1/8 at seven eighths of a step, without triggering the stall clamp.
  const switchRate=Array.from({length:9},(_,i)=>[i*1000/60,i<8?8:1])
  assert.deepEqual(steps(switchRate),[0,0,0,0,0,0,0,0,1])
  assert.deepEqual(steps([[5000],[100],[116.667]]),[0,0,1])
  for (const speed of [1,2,4,8])
    assert.equal(steps(Array.from({length:481},(_,i)=>[i*1000/60,speed])).reduce((a,b)=>a+b),480/speed)
}

function dynamicEdges() {
  // The target chooses a new cell ON the active step. Distance must be sampled after that move.
  for (const [key,at,b,dir,damage] of [
    ['Q',3,7,'L',2],['Q',3,6,'R',0],['H',5,6,'L',0],['H',5,9,'L',3]
  ]) {
    let s=initial({a:4,b})
    for(let t=0;t<=at;t++) s=step(s,[t===0?key:'-',t===at?dir:'-'])
    assert.equal(s.p[1].hp,9-damage)
  }
  let s=initial({a:0,b:12})
  for(let t=0;t<=8;t++) {
    s=step(s,['R','L'])
    assert.deepEqual(s.accepted,t===0||t===8?['R','L']:['-','-'])
  }
  for (const [key,length] of [['Q',17],['H',25],['P',19]]) {
    let frame=step(initial({a:0,b:12}),[key,'-'])
    for(let t=1;t<=length;t++) {
      frame=step(frame,['P','-'])
      assert.equal(frame.accepted[0],t===length?'P':'-')
    }
  }
  for(const name of ['draw','last','trade']) {
    const rows=train(step,PRESETS[name])
    assert.ok(rows[9].reach[0].live)
    for(const f of rows.slice(10,15)) {
      assert.deepEqual(f.guard,[false,false])
      assert.deepEqual(f.reach,[null,null])
    }
    for (const [i,len] of (name==='last'?[17,13]:[17,17]).entries()) {
      const free=rows.find(f=>f.t>9&&ready(f,i))
      assert.equal(free?.t,name==='draw'?undefined:9+4+len-1)
    }
  }
  let bot=new Rival()
  s=initial(opening)
  for (let t=0;t<=94;t++) {
    const key=bot.choose(s)
    s=fightStep(step,s,[[0,17].includes(t)?'L':'-',key])
    bot.after(s)
    assert.equal(s.accepted[1],key,'rejected bot input at '+t)
    if (t===87) assert.deepEqual([key,bot.pattern,bot.rest],['-',1,0])
    if (t===94) assert.equal(key,'L')
  }
  // The final strike resolves before the time limit. A knockout takes precedence.
  for(const hp of [1,3,9]) {
    let f=initial({hpB:hp})
    for(let t=0;t<ROUND_STEPS;t++)
      f=fightStep(step,f,[t===ROUND_STEPS-6?'H':'-','-'])
    assert.equal(f.event.kind,'hit')
    assert.deepEqual(life(f),[9,Math.max(0,hp-3)])
    assert.equal(f.end,'A')
    assert.equal(!!f.timed,hp>3)
    assert.equal(f.stop,4)
    for(let n=0;n<16;n++) {
      f=fightStep(step,f,['L','P'])
      assert.equal(f.event,null)
      assert.deepEqual(f.accepted,['-','-'])
      assert.equal(f.end,'A')
      if (n===3) {
        assert.equal(f.t+1,3604)
        assert.equal(f.stop,0)
        assert.equal(roundCount(f.t+1),3600)
      }
    }
  }
}

export function testCore() {
  // Give named fixture failures priority over the additional edge-case assertions.
  const examples=exchanges()
  clockChecks()
  dynamicEdges()
  repeatCounter()
  return {exchanges:examples,coverage:grid(hit,true),cadence:cadence(),mirrors:mirrorProof()}
}
