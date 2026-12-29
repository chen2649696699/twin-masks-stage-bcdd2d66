import { line,box,ellipse,grad,polygon,clamp,glow } from '../art/brush.mjs'
import { player,spark } from '../art/players.mjs'
import { MOVE } from './engine.mjs'
export const names={'':'待机',Q:'快手',H:'长棍',P:'亮相',counter:'反击',hurt:'受击',fall:'倒地','-':'空拍',L:'左移',R:'右移'}
export const eventName={hit:'单中',trade:'互击',riposte:'防反',dry:'落空'}
export const px=x=>200+100*x
const tint=['#ff925d','#60e9d4']
const face='"PingFang SC","Microsoft YaHei",sans-serif'
const pr=(s,i)=>s.event?.poses[i]??s.p[i]
export function explain(s,i) {
  const f=pr(s,i)
  if (s.last && s.t>s.last.t && s.t<=s.last.t+4) return names[s.p[i].act]||'击停'
  if (f.act==='P' && f.age<=2) return f.age===2?'亮相 · 末帧':'亮相 · '+(f.age+1)+'/3'
  const z=s.reach[i]
  if (z) return names[z.act]+' '+MOVE[z.act].min+'–'+MOVE[z.act].max+' 格 · '+
    (z.live ? (f.result==='miss'?'落空':'判定') : '还差 '+(MOVE[z.act].startup-f.age)+' 步')
  if (f.result==='miss') return names[f.act]+' · 落空'
  if (f.act==='Q'||f.act==='H') return names[f.act]+' · 收招'
  return !f.act && f.dx?names[f.dx>0?'R':'L']:names[f.act]
}
function tag(c,x,y,label,color,size=22) {
  c.save()
  c.font='bold '+size+'px '+face
  c.textAlign='center';c.textBaseline='middle'
  const w=c.measureText(label).width+30
  c.beginPath();c.roundRect(x-w/2,y-size*.85,w,size*1.7,9)
  c.fillStyle='#071323ea';c.fill()
  c.lineWidth=1.8;c.strokeStyle=color;c.stroke()
  c.fillStyle=color;c.fillText(label,x,y+1)
  c.restore()
}

export function drawDuel(c,s,opts) {
  const {ms,quiet,grid,plan,history}=opts
  const viewTime=history?s.t*1000/60:ms
  const d=Math.abs(s.p[1].x-s.p[0].x),side=s.p[0].x<s.p[1].x?1:-1
  const actorScale=d===1?.90:1.04
  const y=673
  const age=s.last ? s.t-s.last.t : 999
  const frozen=age>=1&&age<=4
  const moving=!history && !quiet && !frozen
  c.save()
  // Darken the still behind the combat silhouettes.
  box(c,0,0,1600,900,grad(c,0,0,0,900,'#07122578','#0d1e2414','#1715282d','#0c141923','#050c16cc'))
  const points=s.p.map((f,i)=>{
    const x=px(f.x)
    if (!moving || s.stop || s.event || f.act) return x
    // Visual follow-through only. At contact both silhouettes snap to the settled grid centres.
    return x-f.dx*Math.max(0,f.stride-4)*16
  })
  if (grid) {
    for(let k=0;k<=12;k++) {
      const x=px(k)
      line(c,x-50,616,x-50,679,'#f8cb8638',1.5)
      polygon(c,[[x,644],[x+6,648],[x,652],[x-6,648]],'#f4cf93ac')
    }
    s.reach.forEach((z,i)=>{
      if (!z) return
      const left=px(Math.max(0,z.lo))-48,right=px(Math.min(12,z.hi))+48
      if(left>=right)return
      const y0=576+i*35
      box(c,left,396,right-left,236,grad(c,0,396,0,632,tint[i]+'00',tint[i]+(z.live?'6c':'39')))
      box(c,left,y0,right-left,13,tint[i]+(z.live?'d9':'99'))
      for(let x=left+18;x<right;x+=100)
        line(c,x,y0,x-5,y0+13,'#1513219e',4)
    })
  }
  for (const i of [1,0]) {
    const f=pr(s,i)
    player(c,{x:points[i],y,dir:i?-side:side,i,f,ms:frozen?0:viewTime,scale:actorScale,close:d===1,
      reduced:quiet||frozen||Boolean(s.stop),win:!!s.end&&s.end===(i?'B':'A')&&!s.stop,
      held:frozen,down:frozen?.18:clamp((age-3)/6)})
    if (s.guard[i] && (s.event?.poses[i].age??f.age)===2)
      ellipse(c,points[i],y-145,100,154,null,'#ffe175db',3.7)
  }
  for(const i of [0,1]) {
    const facing=i?-side:side
    const f=pr(s,i)
    if(f.act==='fall' && !s.stop) continue
    const x=clamp(points[i]-facing*(d<3?94:27),98,1502), top=y-340*actorScale
    let note=i?'乙':'甲'
    if (plan && i && !s.stop) note='将出'+names[plan.key]+' · '+(plan.due-s.t)+' 步'
    if (s.guard[i] && f.age===2) note='亮相末帧'
    tag(c,x,top,note,tint[i],21)
    if (plan && i && !s.stop) {
      const w=128,h=5
      box(c,x-w/2,top+22,w,h,'#041320')
      box(c,x-w/2,top+22,w*clamp((plan.due-s.t)/(plan.key==='H'?35:25)),h,tint[i])
    }
    if (f.act==='P'&&f.age<3 && !quiet) glow(c,points[i],y-195,100,'#f8ca5333')
  }
  if(s.last && age<18) {
    const x=s.last.kind==='trade'?(points[0]+points[1])/2:
      s.last.parry>=0?points[s.last.parry]+(s.last.parry?-side:side)*62:
        s.last.damage[0]?points[0]+side*21:points[1]-side*21
    c.save();c.translate(x,y-155*actorScale)
    const factor=d<3?.59:.83
    c.scale(factor,factor);spark(c,0,0,s.last.kind,age,quiet);c.restore()
  }
  if (grid) {
    const labelY=698
    box(c,124,labelY-18,1352,36,'#111321be')
    c.font='bold 18px system-ui';c.textAlign='center';c.textBaseline='middle'
    for(let k=0;k<=12;k++) {
      const x=px(k),who=s.p.findIndex(p=>p.x===k)
      if (who>=0) box(c,x-43,labelY-17,86,34,tint[who]+'55')
      c.fillStyle=who>=0?'#fff6cc':'#fae3bbbf'
      c.fillText((who>=0?['甲 ','乙 '][who]:'')+String(k),x,labelY)
      for (let i=0;i<2;i++) {
        const z=s.reach[i]
        if (z && k>=z.lo&&k<=z.hi) box(c,x-42,labelY+(i?13:-17),84,4,tint[i])
      }
    }
  }
  c.restore()
}
