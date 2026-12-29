// Small painting utilities. Coordinates are in a 1600 × 900 stage.
export const W=1600,H=900
export const tau=Math.PI*2
export const clamp=(k,a=0,b=1)=>Math.max(a,Math.min(b,k))
export function seeded(seed) {
  return () => { seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296 }
}
export function grad(c,x,y,u,v,...colors) {
  const g=c.createLinearGradient(x,y,u,v)
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
  return g
}
export function glow(c,x,y,r,start,end='rgba(255,183,85,0)') {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,start);g.addColorStop(1,end)
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
const cache=new Map()
export function ink(c,d,fill,edge=null,width=1) {
  let p
  if (typeof d==='string') {
    p=cache.get(d)
    if (!p) { p=new Path2D(d); if (cache.size<1400) cache.set(d,p) }
  } else p=d
  if (fill) { c.fillStyle=fill;c.fill(p) }
  if (edge) { c.strokeStyle=edge;c.lineWidth=width;c.stroke(p) }
}
export function polygon(c,points,fill,edge=null,width=1) {
  c.beginPath()
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
  c.closePath()
  if (fill) { c.fillStyle=fill;c.fill() }
  if (edge) { c.lineWidth=width;c.strokeStyle=edge;c.stroke() }
}
export function ellipse(c,x,y,w,h,fill,edge=null,width=1,rot=0) {
  c.beginPath();c.ellipse(x,y,w,h,rot,0,tau)
  if (fill) { c.fillStyle=fill;c.fill() }
  if (edge) { c.lineWidth=width;c.strokeStyle=edge;c.stroke() }
}
export function line(c,x,y,u,v,color,w=1) {
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=color;c.stroke()
}
export function box(c,x,y,w,h,f) { c.fillStyle=f;c.fillRect(x,y,w,h) }
export function at(c,x,y,angle,fn,sx=1,sy=sx) {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(sx,sy);fn(c);c.restore()
}
export function reflect(c,fn) {
  fn(c);c.save();c.translate(W,0);c.scale(-1,1);fn(c);c.restore()
}
export function cloud(c,x,y,size,f,e) {
  at(c,x,y,0,()=>{
    ink(c,'M-170 11 Q-168 8-104 7 Q-52 5-59-2 C-75-24-35-44-16-23 C-14-51 35-66 53-35 Q65-16 56-6 C63-16 87-15 94 1 L186 9 Q211 15 96 15 L-170 15Z',f,e,1.5)
    ink(c,'M-111 11H58 C90 12 85-10 69-6 Q60-4 65 2 M-45 4C-66-19-27-35-20-12 C-16 4-40 7-39-8 M3 9 C-27-24 27-59 42-29 C56 0 12 8 14-15 Q14-26 28-23',null,e,1.65)
  },size)
}
