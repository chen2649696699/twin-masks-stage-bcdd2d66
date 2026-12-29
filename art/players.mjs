import { ink,grad,line,box,polygon,ellipse,at,clamp,tau,glow } from './brush.mjs'
import { mask,PAINT } from './masks.mjs'

const inkBlack='#080f1b',black='#14172a',gold='#f4ba55',white='#ffe9b0'
const lerp=(a,b,t)=>a+(b-a)*t
const mix=(a,b,t)=>a.map((v,k)=>lerp(v,b[k],t))

// A bend constraint keeps both knees and elbows on the intended side of the bone chain.
function joint(a,b,len,side) {
  const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.max(.1,Math.hypot(dx,dy))
  const h=side*Math.sqrt(Math.max(len**2-d*d*.25,0))
  return [(a[0]+b[0])*.5-dy*h/d,(a[1]+b[1])*.5+dx*h/d]
}
function bone(c,a,b,paint) {
  const dx=b[0]-a[0],dy=b[1]-a[1]
  at(c,...a,Math.atan2(dy,dx),paint,Math.max(.24,Math.hypot(dx,dy)/66),1)
}
function leg(c,p,hip,foot,near) {
  const knee=joint(hip,foot,75,near?-1:1)
  bone(c,knee,foot,()=>{
    ink(c,'M-5-19Q19-26 38-16L66-13L70 11Q44 14 19 22Q-10 25-5-19Z',
      grad(c,0,-19,0,22,p.base,p.deep,black),inkBlack,4)
    for(let i=0;i<4;i++) {
      const x=9+11*i,y=19-1.5*i
      line(c,x,-y,x+7,y,i%2?gold:p.lit,2)
      line(c,x+7,-y,x,y,'#ffecaf66',1.5)
    }
    ink(c,'M42-15L66-13V14L40 13L53 0Z',inkBlack,gold,1.2)
  })
  at(c,...foot,0,()=>{
    ink(c,'M-16-14L8-16Q19-3 34-6L42 2L40 12L-21 12Z',black,inkBlack,4)
    ink(c,'M-19 6H36L42 2L40 12H-21Z',white,inkBlack,1.8)
    ink(c,'M-8-11Q4 1 30-3L33 0H1Z',p.lit)
  })
  bone(c,hip,knee,()=>{
    ink(c,'M-14-18Q21-38 47-26L69-22L77 8Q74 32 40 33L16 25L-12 27Z',
      grad(c,0,-29,0,29,p.cloth,black,p.shadow),inkBlack,4)
    ink(c,'M2-19Q40-27 63-14L25-10L43-6L-3 10Z',p.deep)
    ink(c,'M9-19Q29-27 64-18M12 22Q48 25 65 10',null,p.lit,2)
  })
  ellipse(c,...knee,21,18,p.deep,inkBlack,3)
  polygon(c,[[knee[0]-10,knee[1]-12],[knee[0]+19,knee[1]-3],[knee[0],knee[1]+14]],p.base,gold,2)
}

function sleeve(c,p,base,hand,near,open) {
  const elbow=joint(base,hand,57,1)
  bone(c,base,elbow,()=>{
    ink(c,'M-16-18Q10-28 48-20L71-28L81-5L73 22Q30 34-1 21Z',
      grad(c,0,-22,0,28,p.lit,p.base,p.deep),inkBlack,3)
    ink(c,'M4-14Q37-3 62-11Q34-6 21 10L65 8L53 18L13 16Z',p.cloth)
    ink(c,'M10 18Q34 30 70 17M44-19Q39 3 52 23',null,gold,2.6)
  })
  bone(c,elbow,hand,()=>{
    ink(c,'M-7-19Q24-25 55-12L69-14L69 13L42 12L-4 20Z',
      grad(c,0,-20,0,19,p.deep,p.base,p.shadow),inkBlack,3)
    ink(c,'M18-20L29-14L58-16L51 0L60 13L24 15L10 20L18 2Z',
      grad(c,0,-15,0,15,'#754d2f','#e59949','#ffe69d','#6b3328'),inkBlack,2.6)
    ink(c,'M25-14L52-12L44 1L51 9L18 14L26 0Z',p.deep,white,1.6)
    polygon(c,[[28,0],[36,-9],[44,0],[36,9]],p.lit,gold,1.4)
    line(c,60,-11,60,11,white,3.3)
  })
  at(c,...hand,0,()=>{
    if (open) {
      ink(c,'M-11-3L-10-23Q-7-32-3-24L1-12L8-36Q13-39 13-29L11-20L18-31Q21-30 20-23L17-14Q22-23 25-19L21-7L11 9L1 12L-8 8Z',
        '#ecb47b',inkBlack,2.6)
      ink(c,'M0-9L6-15L12-12L20-14L16 1L4 8Z',p.deep)
      line(c,5,-3,14,-6,gold,1.6)
    } else {
      ink(c,'M-7-11Q-5-17 7-14L16-12L19-1L14 10L2 12L-10 5Z',p.deep,inkBlack,3)
      ink(c,'M-5-7L-2-13L12-12L18-8L17-2L9-6L6 0L-2-3Z','#f7c88e')
      line(c,4,-11,3,-6,'#9d5031',1.2);line(c,10,-11,9,-6,'#9d5031',1.2)
    }
  })
}

function skirt(c,p,hip,t,k) {
  at(c,...hip,-.15*k,()=>{
    for(const j of [-1,1,0]) at(c,0,0,j*-.46+.055*Math.sin(t+j),()=>{
      ink(c,'M-27-10Q-27 38-38 75Q-8 100 27 77L22-10Z',
        grad(c,-20,0,19,0,p.shadow,p.base,p.cloth,p.deep),inkBlack,3.4)
      ink(c,'M-22-1L-30 71Q-7 87 21 71L17 0M-32 77Q-6 95 22 77',null,gold,2)
      ink(c,'M-14 19Q-18 37-20 58L-2 69L12 58L8 18L-1 37Z',p.deep,white,1.4)
      ink(c,'M-2 35L3 47L10 49L-3 58L-16 49L-10 48Z',gold)
      for (let m=-2;m<=2;m++) line(c,m*11-4,83-Math.abs(m)*3,m*12-5,94-Math.abs(m)*4,gold,1.5)
    },j===0?.82:1,j===0?.94:1)
  })
}
function body(c,p,hip,lean) {
  at(c,...hip,lean,()=>{
    ink(c,'M-32-2Q-34-37-45-77L-17-102L10-104Q43-90 42-67L30-36L25 2Z',
      grad(c,-48,0,42,0,p.shadow,p.cloth,p.lit,p.base,p.deep),inkBlack,4)
    ink(c,'M-18-100L21-76L31-81L27-64L-9-45L-32-85L-7-65L9-75Z',p.deep,gold,3.4)
    ink(c,'M-28-62Q-15-38 14-56L39-68L31-29L0-15L-31-31Z',p.deep,inkBlack,2)
    for (let i=0;i<4;i++) {
      c.save();c.translate(0,8*i)
      ink(c,'M-31-59Q-12-36 30-57',null,i%2?gold:p.lit,2.1)
      c.restore()
    }
    at(c,8,-53,-.1,()=>{
      ellipse(c,0,0,18,22,p.deep,inkBlack,3)
      ellipse(c,0,0,15,19,p.base,gold,2.5)
      ink(c,'M1-15L4-4L12 0L3 5L-1 15L-5 5L-12 1L-4-3Z',gold)
      ellipse(c,0,0,3.5,4,ivoryColor)
    })
    ink(c,'M-36-21L30-23L34-3L-34 0Z',black,inkBlack,3)
    for(let j=-3;j<=3;j++) box(c,j*9-4,-19,6,13,j%2?'#b46a36':gold)
    polygon(c,[[-11,-12],[5,-26],[20,-11],[4,3]],p.deep,white,2)
    ellipse(c,4,-11,5,6,p.lit,gold,2)
  })
}
const ivoryColor='#ffedaf'
function shoulder(c,p,x,y) {
  at(c,x,y,-.1,()=>{
    ink(c,'M-32-11L-46-24Q-17-15-3-24Q19-29 25-6Q17 19-18 23L-46 14L-28 10L-45-4Z',
      grad(c,-23,-21,-8,20,p.lit,p.base,p.deep),inkBlack,3.8)
    ink(c,'M-38-17Q-13-9-1-20Q16-23 20-6Q1 12-33-3L-23 5M-37 11Q-8 26 20 1',null,gold,2.5)
    ellipse(c,1,-3,9,9,p.deep,gold,2);ellipse(c,1,-3,4,4,white)
  })
}

function tail(c,p,t,w) {
  const tip=Math.cos(2.3*t)*9-w*23
  for(let j=0;j<2;j++) at(c,0,0,j*.38,()=>{
    c.scale(1+w*.1,1)
    c.translate(0,tip*.17)
    c.rotate(.08*Math.sin(t+j))
    ink(c,'M0-9C-64 34-87-67-179-8Q-203 9-238-13Q-226 4-215 10L-237 22C-163 44-168-18-96 4Q-30 39 4 8Z',
      grad(c,-226,0,0,0,p.deep,p.lit,p.base,p.cloth),inkBlack,2.3)
    ink(c,'M-10-1C-77 20-86-54-178-2Q-202 15-219 0 M-222 17Q-188 26-158 4',null,gold,1.6)
  },1-j*.21,1-j*.31)
}

function staff(c,p,grip,rotation,amount,menu) {
  at(c,...grip,rotation,()=>{
    const pre=menu?100:lerp(114,48,amount), end=menu?205:lerp(217,310,amount)
    box(c,-pre,-6,end+pre,12,inkBlack)
    box(c,-pre+2,-4,end+pre-4,8,grad(c,0,-4,0,4,'#fcc471','#8b3927','#391621'))
    for (const [x,j] of [[-pre,1],[end,-1]]) at(c,x,0,0,()=>{
      box(c,0,-8,34,16,inkBlack)
      box(c,2,-6,29,12,grad(c,0,-6,0,6,'#8c4524',white,gold,'#733219'))
      for(let n=0;n<4;n++) box(c,n*6+6,-6,2,12,'#60331e')
      box(c,35,-5,7,10,p.base)
      ellipse(c,0,0,4,6,white)
    },j,1)
    box(c,-33,-5,66,10,p.shadow)
    for(let i=-3;i<=3;i++) line(c,i*8-5,4,i*8,-4,gold,1.5)
    if (amount>.67) {
      for(let j=-1;j<=1;j+=2)
        polygon(c,[[12,j*11],[end-43,j*16],[end+48,0],[end-10,j*6]],p.edge+'b3')
      glow(c,end,0,61,'#ffed927a')
    }
  })
}

export function pose(f,hitHeld=false,hero=false,won=false) {
  const frame=hitHeld?0:f.age
  const action=f.act
  const contact=(delay,recovery)=>frame<delay?-.44*(frame+1)/delay:clamp(1-(frame-delay)/recovery)**2
  const quick=action==='Q'?contact(3,11):0
  const long=action==='H'?contact(5,14):0
  const blocking=action==='P'&&frame<3 ? 1:action==='counter'?clamp(1-frame/11):0
  const guard=action==='P'?clamp((7-frame)/4):blocking
  const reeling=action==='hurt'?clamp(1-frame/16)**2:0
  const drop=action==='fall'?1:0
  const amount=Math.max(0,quick,long)
  const lunge=quick+long
  const rest=hero?-.09:0
  const lean=.122+rest+.19*lunge-.48*reeling-.16*guard-(won?.22:0)
  return {quick,long,guard,blocking,drop,reeling,lunge,amount,lean}
}

export function player(c,opts) {
  const {x,y,i,dir,f,hero=false,reduced=false,win=false,held=false,scale=1,down=1}=opts
  const t=(reduced?0:opts.ms/1000)+i*2.8
  const p=PAINT[i]
  const v=pose(f,held,hero,win)
  const bounce=Math.sin(t*3.5)*(reduced||held?0:3.7)
  const step=f.stride?Math.sin(f.stride*Math.PI/8):0
  const walk=step*dir*f.dx
  const hip=[v.lunge*10-v.reeling*20+walk*9,-113+bounce+v.amount*12+v.guard*4-step*11]
  const lean=v.lean
  const neck=[hip[0]+Math.sin(lean)*102,hip[1]-Math.cos(lean)*102]
  const head=[neck[0]+(opts.close?-3:10),neck[1]-19]
  const ft=hero?78:opts.close?39:53
  const frontFoot=[ft+v.amount*20+walk*13,-13-(walk>0?step*30:0)]
  const backFoot=[-ft+walk*12,-15-(walk<0?step*25:0)]
  const far=[neck[0]+20,neck[1]+27]
  const close=[neck[0]-21,neck[1]+19]
  const fist=mix([82+Math.cos(t*2)*3,-171+ bounce],[142,-193],Math.max(0,v.quick))
  fist[0]+=Math.min(0,v.quick)*129-v.guard*35-45*v.reeling
  fist[1]-=v.guard*45+20*v.reeling
  if (win) {fist[0]=27;fist[1]=-108}
  const staffAngle=(hero?-1.94:-1.96)+v.long*1.975+v.guard*.52-.3*v.reeling+Math.sin(t*1.7)*.026
  let grip=mix([-58,-116+bounce],[139,-175],Math.max(0,v.long))
  grip[0]+=v.guard*91+v.quick*33
  grip[1]+=Math.min(v.long,0)*202-v.guard*24
  if (win) grip=[-60,-169]
  const fall=v.drop*down
  ellipse(c,x-50*dir*fall,y-5,114*scale+62*fall,19*scale,'#09081285')
  ellipse(c,x-25*dir*fall,y-3,76*scale,10*scale,'#0907179c')
  at(c,x,y,-1.45*dir*fall,()=>{
    c.translate(0,-fall*32)
    tailAt()
    leg(c,p,[hip[0]-7,hip[1]],backFoot,false)
    leg(c,p,[hip[0]+9,hip[1]],frontFoot,true)
    const fwd=v.long>0
    if (!fwd) staff(c,p,grip,staffAngle,0,hero)
    sleeve(c,p,far,fist,false,v.quick<=.08)
    skirt(c,p,hip,t,v.lunge)
    body(c,p,hip,lean)
    at(c,...neck,lean*.64,()=>{
      ink(c,'M-33-1Q-22 17 26 9L33 15Q12 31-26 24Z',p.base,inkBlack,3)
      ink(c,'M-29 11Q-7 25 26 12',null,gold,2.8)
    })
    at(c,...head,lean*.65+.12*v.guard,()=>mask(c,i,t,reduced),1.08)
    if (fwd) staff(c,p,grip,staffAngle,v.long,hero)
    sleeve(c,p,close,grip,true,false)
    shoulder(c,p,...close)
    if (v.guard>0) {
      c.save();c.globalAlpha*=v.guard
      glow(c,57,-177,113,p.lit+'60')
      c.beginPath();c.arc(15,-171,97,-1.2,1.2)
      c.lineWidth=6;c.strokeStyle=white;c.stroke()
      for(let k=-3;k<=3;k++) at(c,15,-171,k*.32,()=>{
        polygon(c,[[92,0],[103,-6],[110,0],[103,6]],p.lit,gold,1)
      })
      c.restore()
    }
    if (Math.max(0,v.quick)>.45) {
      const q=v.quick
      glow(c,139,-190,57,p.lit+'a8')
      for(let j=-1;j<2;j++) polygon(c,[[95,-177+11*j],[159*q,-189+17*j],[199*q,-179+7*j]],j?gold+'ac':'#ffeed8d1')
    }
    function tailAt() {
      at(c,neck[0]-7,neck[1]+12,lean*.29,()=>tail(c,p,t,v.amount),hero?.9:.62,.85)
    }
  },scale*dir,scale)
}

export function spark(c,x,y,kind,age,reduced) {
  if (age>18) return
  const t=clamp(age/18),fade=1-t
  c.save();c.translate(x,y);c.globalAlpha*=fade
  const bright=kind==='riposte'?'#97ffea':kind==='trade'?'#fff5b7':'#ffb362'
  const r=reduced?49:45+110*t
  glow(c,0,0,112,bright+'92')
  ellipse(c,0,0,r,r,null,bright+'cb',3+2*fade)
  if (!reduced) for(let k=0;k<17;k++) at(c,0,0,k*tau/17+age*.007,()=>{
    const m=(k%3+1)*22*fade
    polygon(c,[[r*.5,-4],[r+m,0],[r*.48,5],[r*.17,0]],k%2?bright:'#fffcda')
  })
  ellipse(c,0,0,16*fade,16*fade,'#fffef5')
  c.restore()
}
