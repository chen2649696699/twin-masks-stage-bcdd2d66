import { initial, makeReferee } from '../final/engine.mjs'
import { corpus, oracle, swap } from './oracle.mjs'

export function duel(step, test) {
  const {distance,side,left,right,offset,hpA,hpB}=test
  let s=initial({a:6,b:6+distance*side,hpA,hpB}), event=null, resume=-1
  for (let t=0;t<=24;t++) {
    s=step(s,[t===6 ? left:'-',t===6+offset?right:'-'])
    if (s.event) {
      if (event) throw Error('repeated contact '+JSON.stringify(test))
      event=s.event
    }
    if (event && !s.stop && t>event.t) {
      if (t!==event.t+4) throw Error('hitstop duration '+JSON.stringify(test))
      resume=t+1
      break
    }
  }
  return [event?.t??-1,s.p[0].hp,s.p[1].hp,event?.kind??'dry',resume]
}
const equal=(a,b)=>a.every((v,i)=>v===b[i])
export function grid(contains, includeDefect=false) {
  const totals={cases:0,hit:0,dry:0,riposte:0,trade:0,draws:0,mirrored:0}
  const step=makeReferee(contains)
  // The deliberate mutant restores the inclusive, one-cell-too-wide right boundary.
  const wide=makeReferee((r,x,y)=>contains({x:r.x+.25,y:0,width:r.width+.5,height:1},x,y))
  let broken=0
  for (const c of corpus()) {
    const a=duel(step,c), ref=oracle(c)
    const check=(ok,id,expected,found)=>{
      if (!ok) throw Error(id+' '+JSON.stringify({c,expected,found}))
    }
    check(equal(a,ref),'R4/T4',ref,a)
    const twin=duel(step,swap(c))
    const translate=t=>t<0?-1:t-c.offset
    const reversed=[translate(a[0]),a[2],a[1],a[3],translate(a[4])]
    check(equal(twin,reversed),'R5/T5',reversed,twin)
    if (includeDefect && !equal(duel(wide,c),ref)) broken++
    totals.cases++; totals[a[3]]++; totals.mirrored++
    if (!a[1] && !a[2]) totals.draws++
  }
  const expect=[5616,2096,3224,240,56,14,5616]
  if (!equal(Object.values(totals),expect)) throw Error('R4/T4 totals '+JSON.stringify(totals))
  if (includeDefect && broken!==840) throw Error('R4/T4 mutant '+broken)
  return {...totals,...(includeDefect?{mutantDifferences:broken}:{})}
}
