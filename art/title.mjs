import {ink,grad,at,line,ellipse,seeded,polygon} from './brush.mjs'

// A hand-cut three-character title. The four stroke groups are drawn individually.
const YOU='M7 22Q23 26 47 10L59 16C53 36 48 56 37 71Q23 103-2 111Q24 82 29 65Q38 40 37 32Q14 45 7 22ZM8 42Q50 64 59 93L54 101Q49 101 44 88Q29 66 8 42Z'
const RIGHT='M51 13Q62 19 108 3L126 11Q121 16 111 20Q101 49 84 73Q64 106 24 124Q60 91 70 71Q87 38 87 25Q61 42 51 13ZM51 29Q76 64 104 80Q120 95 146 95L114 115L102 111C79 91 63 68 51 29Z'
const FACE='M-1 10Q29 14 104 0L125 8L118 13Q67 19 11 25Z M49 19L74 16Q57 37 35 45L31 44Z M8 37L25 43L24 109L15 120Q7 95 8 37Z M18 38Q52 35 101 25L120 33L113 45L109 105L98 119L88 102L94 42L21 49Z M33 45L48 42L48 99L37 108Z M66 41L81 38L74 103L63 102Z M42 60L69 52L71 62L41 68Z M41 80L68 73L69 82L41 88Z M16 103Q44 102 101 92L102 103L20 114Z'
const SPEAR='M52 50L117 24L131 28L118 36L57 59Z M60 3L74-5L84 0Q81 43 95 74Q108 104 122 103L127 74L137 107L130 126L114 124Q85 106 77 77Q65 41 67 13Z M110 44L123 50Q99 89 48 123L37 124Q82 85 110 44Z M92 1Q112 0 119 13L108 24Q106 16 92 1Z'
export function title(c) {
  c.save()
  c.translate(800,300)
  c.rotate(-.076)
  c.transform(1,0,-.13,1,0,0)
  const black='#101525',r=seeded(111)
  c.shadowColor='#ffdfa670';c.shadowBlur=8
  for (const [x,y,s,p] of [[-211,-55,1,YOU+RIGHT],[-54,-63,.99,FACE],[85,-50,.94,YOU+SPEAR]]) {
    at(c,x,y,0,()=>{
      ink(c,p,null,'#fae6b7',4)
      const brush=grad(c,0,0,32,130,'#25202a','#0c101a','#201721')
      for(const part of p.split(/(?=M)/)) ink(c,part.trim(),brush,black,1.3)
      c.save();c.clip(new Path2D(p))
      c.shadowBlur=0
      for(let k=0;k<58;k++) {
        const sx=r()*132,sy=r()*128
        line(c,sx,sy,sx+8*r(),sy-r()*3,'#f5dc9e45',.35+r())
      }
      c.restore()
    },s*1.12,s*1.18)
  }
  c.shadowBlur=0
  ink(c,'M-190 98Q-14 50 192 92Q166 92 150 94L184 100Q6 77-166 115L-156 107L-204 113Z','#b22b25')
  ink(c,'M-139 118Q-32 88 126 99 M-196 97Q-118 71 8 73',null,'#a52621',1.9)
  for(let j=0;j<24;j++) {
    const x=-194+r()*357
    ellipse(c,x,78+Math.pow(x-96,2)*.00045-3*r(),r()*3,r()*2,'#9c3222')
  }
  at(c,236,50,.15,()=>{
    polygon(c,[[0,0],[34,0],[34,48],[0,48]],'#b32722','#ffe2a0',2.4)
    ink(c,'M5 6H29V43H5ZM10 13H17M9 19H26M11 24V35M17 20V33M17 26H20M7 36L20 31M20 10L22 29L27 37L28 31M24 11L26 15',null,'#ffebbb',1.9)
  })
  c.restore()
}
