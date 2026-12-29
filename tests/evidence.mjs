import { readFileSync } from 'node:fs'
import { deepStrictEqual } from 'node:assert/strict'
import { corpus,oracle } from './oracle.mjs'
import { duel } from './grid.mjs'
import { makeReferee } from '../final/engine.mjs'
import contains from '../vendor/Contains.cjs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const columns='t,clock,Ain,Bin,Aused,Bused,Ax,Bx,Ahp,Bhp,A[pose/age/stride/result],B[pose/age/stride/result],event,stop,end'
function matrix() {
  const step=makeReferee(contains)
  const rows=['distance,side,A,B,offset,hpA,hpB,t,finalA,finalB,kind,resume']
  for (const c of corpus()) {
    const ob=duel(step,c)
    deepStrictEqual(ob,oracle(c))
    rows.push([...Object.values(c),...ob].join(','))
  }
  return rows.join('\n')+'\n'
}
export function evidence(r) {
  const json=x=>JSON.stringify(x)+'\n'
  return {
    'evidence/exchanges.json':json({columns,...r.exchanges}),
    'evidence/grid.csv':matrix(),
    'evidence/match.json':json({columns,...r.cadence}),
    'evidence/mirror.json':json({columns,plays:r.mirrors})
  }
}
const columnsHeadline='requirement,test,points,action,expected,observed,evidence'
export function traces(r) {
  const life=tag=>r.exchanges[tag].actual.slice(1,3).join(':')
  const event=t=>r.exchanges[t].actual[0]
  const trade=r.exchanges.T1a.frames
  const revisit=[9,14,9].map(i=>trade[i].slice(8,10).join(':')).join('→')
  return [
    ['R1','T1',15,'两格互击→三格单中→双方倒地','9步 1:2 / 1:4 / 0:0',
      event('T1a')+'步 '+['T1a','T1b','T1c'].map(life).join(' / '),'evidence/exchanges.json'],
    ['R2','T2',20,'第7步P→第6步P→第9步P→甲空拍乙第7步P','9步 2:4 / 4:2 / 2:4 / dry 4:4',
      event('T2a')+'步 '+['T2a','T2b','T2c'].map(life).join(' / ')+' / '+r.exchanges.T2d.actual[3]+' '+life('T2d'),'evidence/exchanges.json'],
    ['R3','T3',15,'第9至14步再倒回第9步','4 3 2 1 0 0 / 逻辑时钟10 / 1:2→1:2→1:2',
      r.exchanges.T1a.frames.slice(9,15).map(a=>a[13]).join(' ')+' / 逻辑时钟'+trade[14][1]+' / '+revisit,'evidence/exchanges.json'],
    ['R4','T4',20,'全格枚举 单中/无命中/防反/互击/双倒及旧框','5616 2096/3224/240/56/14 旧框偏差840',
      r.coverage.cases+' '+[r.coverage.hit,r.coverage.dry,r.coverage.riposte,r.coverage.trade,r.coverage.draws].join('/')+' 旧框偏差'+r.coverage.mutantDifferences,'evidence/grid.csv'],
    ['R5','T5',15,'身份交换+时间平移及渲染帧率复演','5616 对称 30/60/120 同步',
      r.coverage.mirrored+' 对称 '+r.cadence.hz.join('/')+' 同步','evidence/grid.csv|evidence/match.json'],
    ['R6','T6',15,'训练→整局→左右互击与末帧防反→重试','固定输入甲胜 2 种解法 4 次过台',
      '固定输入'+({A:'甲胜',B:'乙胜',draw:'平局'})[r.cadence.outcome]+' '+new Set(r.mirrors.map(x=>x.solution)).size+' 种解法 '+r.mirrors.length+' 次过台','evidence/match.json|evidence/mirror.json']
  ]
}
export function csv(r) {
  return [columnsHeadline,...traces(r).map(x=>x.join(','))].join('\n')+'\n'
}
export function verifyTrace(r) {
  const [head,...actual]=read('TRACE.csv').trimEnd().split(/\r?\n/)
  if (head!==columnsHeadline) throw Error('TRACE.csv columns')
  let score=0
  for (const row of traces(r)) {
    const [req,test,points,,expected,observed,path]=row
    if(expected!==observed) throw Error(req+'/'+test+' measured '+observed+' expected '+expected)
    const matches=actual.filter(v=>v.split(',')[0]===req)
    if (matches.length!==1 || matches[0]!==row.join(',')) throw Error('TRACE.csv '+req+'/'+test+' missing, duplicate or modified')
    if (!read('REQUIREMENTS.md').includes('## '+req+' ') || !read('AGENT_PLAY.md').includes('| '+test+' |')) throw Error(req+'/'+test+' requirement or rubric not found')
    for (const file of path.split('|')) {
      if (!read(file)) throw Error(req+'/'+test+' replay missing '+file)
    }
    score+=points
  }
  if (actual.length!==6 || score!==100) throw Error('TRACE.csv coverage')
  for(const [file,body] of Object.entries(evidence(r))) {
    const found=read(file)
    if (found!==body) {
      let i=0
      while(i<found.length && found[i]===body[i])i++
      throw Error('replay differs '+file+' character '+i+' near '+body.slice(i,i+44))
    }
  }
}
