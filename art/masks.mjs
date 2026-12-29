// Hand-drawn masks and crowns in local head coordinates, looking toward +X.
import { ink,line,at,ellipse,grad,tau,polygon } from './brush.mjs'
const dark='#0d111e',gold='#f6bd57',ivory='#fff0c6'
export const PAINT=[
  { base:'#ca2d29',lit:'#ff6d38',deep:'#610e22',edge:'#ffe6ae',cloth:'#86172a',shadow:'#3c0e23',pale:'#ffb358' },
  { base:'#087e8b',lit:'#46d9c2',deep:'#0c334d',edge:'#b8ffec',cloth:'#0c5064',shadow:'#101f38',pale:'#66dcd7' }
]
function gem(c,x,y,r,p) {
  ellipse(c,x,y,r,r,dark,gold,1.3)
  ellipse(c,x,y,r*.7,r*.73,p.base,p.lit,1.3)
  ellipse(c,x-r*.2,y-r*.24,r*.26,r*.2,ivory)
}
function plume(c,angle,scale,flutter,p) {
  at(c,-16,-29,angle,()=>{
    const point=t=>[-158*t,-164*t+219*t*t+flutter*t*t]
    const [x,y]=point(1)
    const plume=new Path2D()
    plume.moveTo(0,0);plume.quadraticCurveTo(-80,-82,x,y)
    ink(c,plume,null,dark,7)
    ink(c,plume,null,gold,3)
    for(let i=2;i<=22;i++){
      const t=i/22, [x,y]=point(t)
      at(c,x,y,Math.atan2(-164+438*t+2*flutter*t,-158),()=>{
        ink(c,'M-4 0L6-4L3 0L7 4Z',i%2?ivory:p.base,dark,.9)
      })
    }
    at(c,x,y,-.35,()=>{
      ink(c,'M0-8 Q24 10 1 44 Q-15 10 0-8',p.deep,gold,1.3)
      ink(c,'M0-4 Q12 9 0 29 Q-9 10 0-4',p.lit)
      ellipse(c,0,9,3.4,6,dark,ivory,1)
    })
  },scale)
}

export function crown(c,i,t,reduced) {
  const p=PAINT[i],wave=reduced?0:Math.sin(t*2.4)*9
  plume(c,-.13,.94,wave,p)
  plume(c,.24+i*.14,1.25,-wave*.68,p)
  // Black lacquer under-cap.
  ink(c,'M-26 14 Q-59-12-28-35 Q-9-54 16-29 L25-4 L9 14Z',dark,'#030914',3)
  ink(c,'M-34-2 Q-65-15-54-40 Q-33-22-10-29 L-19-10Z',p.base,dark,3)
  ink(c,'M-31-10 Q-51-19-52-32 M-38-8 Q-69-14-66-30',null,gold,2)
  ink(c,'M-29-7L-40-43L-25-34Q-21-65-6-70Q-9-46 3-44L16-62Q29-46 16-26Z',
    grad(c,-21,-63,1,-22,p.lit,p.base,p.deep),dark,3)
  ink(c,'M-31-23L-37-39L-21-29Q-20-49-9-63L-8-46Q-7-36 3-37L16-58Q22-46 17-39',null,gold,2.1)
  for(const [x,y,r] of [[-32,-33,7],[-20,-46,8],[0,-51,8],[16,-40,7],[-15,-29,11]]) gem(c,x,y,r,p)
  for (let k=0;k<8;k++) ellipse(c,-33+k*7,-17-Math.sin(k*.45)*12,3,3,ivory,dark,.9)
}

export function mask(c,i,t=0,reduced=false) {
  const p=PAINT[i]
  crown(c,i,t,reduced)
  // Plane of the mask turns three quarters to camera.
  ink(c,'M-24-12Q-8-32 20-24L28-15L26-4L32 6L27 10L24 25L12 33L-6 26L-26 8Z',
    grad(c,-18,14,23,-14,'#ad6745','#fff0c2','#fff6df'),dark,3.7)
  if (!i) {
    ink(c,'M-20-11Q4-29 20-23L24-15Q13-26 12-14L17-6L13 5L22 13L14 19L8 10L3 5Q-15 13-17-4Z',
      '#c8221d')
    ink(c,'M-15-10Q-6-22 9-19Q3-14 10-10Q-3-14-12-3Z M20-17Q27-14 24-7L18-6Z',dark)
    ink(c,'M-14 8Q-6 5 4 9L12 18L7 18L8 24Q-6 20-14 8',p.base)
    ink(c,'M-4-6L2-7L10 1L4 1Z',ivory)
    ink(c,'M13 22L24 18L18 25L14 25Z',p.deep)
  } else {
    ink(c,'M-21-9Q-5-27 22-21Q28-15 24-6L20-9L18 1L11 8L7 16L13 29L-6 22L-20 4Z',
      grad(c,-15,-5,23,19,'#07636b','#06273f','#09142a'))
    ink(c,'M-17-6Q-4-23 13-19L5-12L14-5L4-7L-8-3L-12 6Z M10-16L22-18L18-11L14-9Z',p.lit)
    ink(c,'M-16 6Q-7 10-2 5L6 11L3 13Q-14 13-16 6M12 12L26 11L24 15L16 17Z',ivory)
    ink(c,'M20-20L27-16L18-12L14-6L11-12Z',gold)
    ink(c,'M-2 18Q7 14 10 25Z M14 20L24 18L21 23Z',p.base)
    ink(c,'M-6-15L-13-7L-6-6L-1-9L7-8Z',ivory)
  }
  ink(c,'M-12-6Q-3-11 13-1Q1 7-7 0L-16-6Z M20-2L27-10L26-2L23 3Z',dark)
  ink(c,'M-5-3L9-1Q1 3-5-3M22-1L26-6L25-2Z',ivory)
  ellipse(c,5,-.6,1.5,2,dark)
  ink(c,'M20 1L18 7L23 9L26 7M8 17Q16 20 25 15M15 28L20 26',null,dark,1.7)
  ink(c,'M-13-22Q6-36 23-25L29-18Q12-25-12-13Z',p.base,dark,2.7)
  ink(c,'M-11-17Q7-29 26-20',null,gold,2.4)
  gem(c,-22,1,12,p)
  // Pendant fringe.
  for(let j=0;j<3;j++) at(c,-30+j*5,8,-.1+.12*j+(reduced?0:.13*Math.sin(t*2.4+j*.3)),()=>{
    line(c,0,0,0,30,gold,1.7)
    for (let k=1;k<=4;k++) ellipse(c,0,k*6,2.5,3,k%2?ivory:p.lit,dark,.7)
    ink(c,'M0 24Q-5 28-4 45L0 41L4 45Q5 26 0 24',p.lit,dark,1)
  })
}
