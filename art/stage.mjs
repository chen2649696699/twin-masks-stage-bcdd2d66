// An imaginary lakeside theatre, painted once. The small moving elements live on their own layer.
import {W,H,tau,seeded,grad,glow,ink,line,box,ellipse,polygon,at,reflect,cloud} from './brush.mjs'

function ridge(c,rand,y,n,amp,color,bright) {
  const height=x=>y-amp*(.44+.2*Math.sin(x*.014+7*n)+.16*Math.cos(x*.029+n)+.12*Math.cos(x*.052+n)
    +.08*Math.sin(x*.121+n)+.014*Math.sin(x*.678)) + (1-Math.min(1,Math.abs(x-800)/510))*amp*.45
  const p=new Path2D()
  p.moveTo(-2,650)
  for (let x=0;x<=W;x+=2) p.lineTo(x,height(x)+rand()*4)
  p.lineTo(W+2,650);p.closePath()
  ink(c,p,color)
  c.save();c.clip(p)
  for(let j=0;j<780;j++) {
    const x=rand()*W, h=height(x), step=x<800?1:-1
    const w=(9+rand()*29)*step
    polygon(c,[[x-w,h+46],[x+3,h-6],[x+1.4*w,h+18],[x+w,h+27],[x+3*w,h+94]],bright)
  }
  c.restore()
}

function pagoda(c,x,y,scale) {
  at(c,x,y,0,()=>{
    const shade='#173038'
    line(c,0,-180,0,-134,shade,2.5)
    for(let i=0;i<3;i++) ellipse(c,0,-170+6*i,3,3,shade)
    box(c,-26,-112,52,112,shade)
    for(let i=0;i<4;i++) {
      const yy=-116+i*31
      at(c,0,yy,0,()=>{
        ink(c,'M-56-8Q-38 13-2-35H2Q38 13 56-8L48 2H-48Z',shade)
        ink(c,'M-55-7Q-40 8-4-33M4-33Q40 8 55-7',null,'#c58c55',1.3)
        for(let k=-2;k<=2;k++) box(c,k*9-2.5,6,5,8,'#f4c077')
        for(let x of [-39,39]) ellipse(c,x,7,2,4,'#e47b40')
      },.63+i*.16,1)
    }
    glow(c,0,-50,53,'#ef802625')
  },scale)
}

function lake(c,r) {
  box(c,0,0,W,590,grad(c,0,0,0,575,'#040e1c','#112c41','#245563','#9c9680','#edd2a0'))
  glow(c,800,298,510,'#f9ca79bb')
  for(let i=0;i<280;i++) {
    const x=r()*W,y=r()*370
    ellipse(c,x,y,.4+r()*1.3,.4+r(),i%3?'#fae6ae8c':'#ffe7bd49')
  }
  for (const rad of [220,228,252]) ellipse(c,800,310,rad,rad,null,'#e5c78950',rad===228?2:.9)
  ellipse(c,800,310,211,211,grad(c,800,99,800,523,'#f6c17d','#ffedbd','#f7dfa6','#cf955c'))
  c.save()
  c.beginPath();c.arc(800,310,211,0,tau);c.clip()
  for(let n=0;n<660;n++) {
    const x=586+r()*428,y=100+r()*420
    ellipse(c,x,y,r()*27,r()*12,n%2?'#bf752409':'#fff8bd12',null,1,r()*tau)
  }
  for(const [x,y,z] of [[601,201,.7],[997,241,.52],[942,162,.3],[742,475,.8]])
    cloud(c,x,y,z,'#db954521','#a8642828')
  c.restore()
  for (const [x,y,z] of [[310,261,1.1],[1209,267,1.35],[1043,348,.68],[541,330,.85],[341,192,.43],[1322,149,.49]])
    cloud(c,x,y,z,'#334c515e','#f9ce8282')
  for (let j=0;j<23;j++) {
    const y=301+r()*160,x=r()*W
    ellipse(c,x,y,30+r()*207,r()*3,'#ffdca334')
  }
  ridge(c,r,444,1,120,grad(c,0,275,0,471,'#284e5f','#6a8580','#cbb58d'),'#ffe1ab10')
  ridge(c,r,483,2,92,grad(c,0,314,0,488,'#0f3644','#446568','#899184'),'#f8d2a312')
  pagoda(c,453,436,.89);pagoda(c,1179,453,.49)
  ridge(c,r,494,3,52,grad(c,0,395,0,505,'#152c36','#113b41','#2e5050'),'#ffeab809')
  for(let i=0;i<240;i++) {
    const x=r()*W,y=492-14*r()
    if (x>690 && x<910) continue
    box(c,x,y,14,499-y,'#1e363b')
    polygon(c,[[x-6,y+2],[x+6,y-6],[x+17,y+2]],'#122832')
    if (i%2===0) box(c,x+4,y+2,4,3,'#f6aa5f')
  }
  box(c,0,496,W,106,grad(c,0,496,0,606,'#477171','#154351','#092631'))
  for(let j=0;j<1050;j++) {
    const x=r()*W,y=496+r()*91
    box(c,x,y,1+r()*45,r()*1.5,Math.abs(x-780)<r()*194?'#ffe09b90':j%3?'#add6ca27':'#00121e36')
  }
  glow(c,800,482,230,'#f1b55349')
  for (let j=0;j<11;j++) {
    const x=1016+104*r(),y=186+j*4.6
    at(c,x,y,.18,()=>ink(c,'M-9-3Q-5-4 0 1Q3-4 10-5Q4-2 0 4Q-2 0-9-3','#0d2635b5'),.38+r()*.61)
  }
}

function floor(c,rand) {
  box(c,0,572,W,328,grad(c,0,569,0,900,'#53261d','#86402a','#4d2824','#241620','#100f19'))
  for (let j=0;j<=46;j++) {
    const x=(j-23)*48+800,u=800+(x-800)*2.23
    polygon(c,[[x,572],[x+48,572],[u+107,900],[u,900]],['#e4933420','#120d1c21','#270d0955','#d3964c12'][j%4],'#2b1718',1.8)
    line(c,x+2,575,u+2,900,'#f19e6544',1)
  }
  for(let k=0;k<3000;k++) {
    const x=rand()*1680-40,y=574+rand()*326
    const d=(rand()+.1)*32
    line(c,x,y,x+(x-800)*d/(y-309),y+d,rand()>.5?'#e6a16114':'#38111826',rand()*2)
  }
  for (const y of [592,641,712,832]) {
    line(c,0,y,W,y,'#150d1380',3);line(c,0,y+2,W,y+2,'#cc775c38',1)
  }
  c.save();c.translate(800,583);c.scale(1,.58)
  glow(c,0,0,486,'#ffd57572')
  c.restore()
  // Brass inlays on the boards.
  for(const side of [-1,1])
    for(const x of [645,654,666]) line(c,800+x*side,572,800+x*side*1.64,900,'#ebab5759',2)
  for (const radius of [187,205,212]) ellipse(c,800,672,radius,radius*.236,null,'#ffc46668',1.6)
  c.save();c.translate(800,672);c.scale(1,.236)
  for(let i=0;i<12;i++) at(c,0,0,tau*i/12,()=>{
    ink(c,'M0-42C-64-111-24-156 0-179C24-156 64-111 0-42M0-62V-155',null,'#ffc6644c',3)
  })
  c.restore()
  box(c,0,734,W,166,grad(c,0,734,0,900,'#050c1700','#090c16aa','#060b13fb'))
}

function rail(c) {
  const wood=grad(c,0,521,0,536,'#fcad58','#8e3926','#431f1b','#0c1922')
  for(let x=-40;x<1620;x+=80) {
    box(c,x,533,5,42,'#321a1c')
    line(c,x,537,x,573,'#d6883b',1)
    polygon(c,[[x+10,554],[x+42,537],[x+74,554],[x+42,573]],null,'#431e1b',6)
    polygon(c,[[x+10,554],[x+42,537],[x+74,554],[x+42,573]],null,'#bc673f',1.3)
    ellipse(c,x+42,554,6,6,'#58231e','#d89546',1.5)
  }
  box(c,0,521,W,15,wood)
  box(c,0,569,W,9,grad(c,0,569,0,580,'#fdcf79','#852c1e','#10121a'))
  for(let x=0;x<=1600;x+=200) {
    box(c,x-10,506,20,70,grad(c,x-10,0,x+10,0,'#221421','#932a21','#bf4c28','#3c1215'))
    for(let y of [504,510,557,569]) box(c,x-13,y,26,4,'#c3803e')
    polygon(c,[[x-12,502],[x,489],[x+12,502]],'#7b3724','#edb962',1.5)
    glow(c,x,496,42,'#f68e2e60')
    ellipse(c,x,494,3,4,'#ffc264')
  }
}

function frame(c,r) {
  reflect(c,()=>{
    // Silk cords and floral brass cap on the lacquered pillars.
    box(c,0,0,83,617,grad(c,0,0,83,0,'#0d101c','#3d1017','#7d1b1d','#b33a20','#4c1519'))
    for(const y of [135,151,454,461,570,589,609]) {
      box(c,0,y,88,9,grad(c,0,0,89,0,'#2a1720','#a46630','#ffe09b','#98532b'))
    }
    for(let i=0;i<7;i++) {
      const y=173+i*39
      polygon(c,[[42,y],[55,y+21],[42,y+37],[29,y+21]],null,'#dc974553',2)
      ellipse(c,42,y+20,5,6,'#e69f5555')
    }
    for(const x of [140,286]) {
      line(c,x,0,x,x===140?219:145,'#2e1622',3)
      line(c,x+1,0,x+1,x===140?219:145,'#f2cb7555',1)
    }
    // Gathered silk. The scallops overlap the lintel, with worn gold edging.
    ink(c,'M0 0H800C783 30 680 59 567 60Q402 86 266 146Q137 182 34 369L0 335Z',
      grad(c,0,0,85,315,'#130e1c','#650e1e','#9f2627','#210c17','#370b16'),'#4a1519',4)
    ink(c,'M0 0H800C778 20 678 41 519 47Q332 68 246 126Q103 184 0 225Z',
      grad(c,0,0,318,195,'#120a17','#631122','#a82425','#3f0c1a','#b3302d','#440e1c'))
    for (let i=0;i<10;i++) {
      c.save();c.translate(0,i*6.4)
      ink(c,'M-5 184C145 148 194 38 480 32',null,i%3?'#23091a38':'#f55a362c',i%3?5:3)
      c.restore()
    }
    ink(c,'M800 0C730 29 626 39 519 47Q332 68 246 126Q103 184 0 225 M603 57Q480 80 391 88',null,'#d3994d',3)
    ink(c,'M800 0C783 30 680 59 567 60Q402 86 266 146Q137 182 34 369',null,'#d78a44',4)
    ink(c,'M564 53Q402 78 263 138Q130 176 30 353',null,'#efaf528c',2)
    for(let j=0;j<42;j++) {
      const x=75+j*13, y=x<266?369-(x-34)*1.15+(x-34)**2*.0008:146-(x-266)*.431+(x-266)**2*.00047
      line(c,x,y,x,y+6+j%3,'#ffba5d88',1.1)
      if (j%3===0) ellipse(c,x,y+6,2.7,3.8,'#e6a24eab')
    }
    // Branch and blossoms cut out against the haze.
    ink(c,'M65 385Q152 290 300 356L354 353Q314 367 256 354Q189 338 154 366Q98 377 65 419Z','#110f1b')
    ink(c,'M138 351L220 293L295 288L241 301L265 315L221 304L170 355Z M237 345L307 310L331 277L314 317L280 344Z','#15131f')
    for(const [x,y] of [[172,345],[214,311],[249,295],[273,293],[311,313],[340,355],[256,352],[135,367],[326,289]]) {
      for(let j=0;j<6;j++) {
        const bx=x+(r()-.5)*46,by=y+(r()-.5)*33,u=r()*2+2
        for(let k=0;k<5;k++) ellipse(c,bx+Math.cos(tau*k/5)*u,by+Math.sin(tau*k/5)*u,u,u*.77,j%2?'#b9423f':'#de7354',null,1,tau*k/5)
        ellipse(c,bx,by,u*.54,u*.54,'#ffcd71')
      }
    }
    box(c,0,0,212,H,grad(c,0,0,212,0,'#070b17bf','#070b1700'))
  })
}

function lantern(c,x,y,size,sway) {
  at(c,x,y,sway,()=>{
    glow(c,0,55,157,'#ff722f91')
    line(c,0,-68,0,10,'#37202a',4)
    for(let i=-2;i<=2;i++) {
      line(c,i*2.6,108,i*3.2,164+Math.cos(i*3)*4,i%2?'#ce4121':'#f98c35',2)
    }
    ellipse(c,0,53,47,56,grad(c,-43,0,46,0,'#8e1b13','#f34919','#ffb441','#f05013','#8e1b13'),'#351221',3)
    for(let i of [15,30,42]) ellipse(c,0,53,i,56,null,'#8c211756',1.7)
    for(const y of [9,15,91,97]) line(c,-27,y,27,y,'#8d281b8c',2)
    glow(c,0,55,66,'#ffda6563')
    for (let top of [-4,101]) {
      box(c,-19,top,38,9,'#34161c');box(c,-20,top+3,40,2.5,'#e1a150')
    }
    ellipse(c,0,119,7,7,'#df6434','#ffc467',2)
    polygon(c,[[0,21],[27,53],[0,85],[-27,53]],null,'#ffef968e',1.6)
    cloud(c,0,57,.136,'#fce47bbb','#ac4609')
  },size)
}

export function paintStage(c) {
  c.save();c.lineJoin='round';c.lineCap='round'
  const r=seeded(957)
  lake(c,r);floor(c,r);rail(c);frame(c,r)
  // The same paper tooth is painted once per stage, never resampled between frames.
  for(let k=0;k<42000;k++) box(c,r()*W,r()*H,r()*2+.7,1,k%3?'#fae4ac11':'#08091b18')
  c.restore()
}
export function atmosphere(c,ms,reduced=false) {
  const t=reduced?0:ms*.001
  reflect(c,()=>{
    lantern(c,141,204,.87,.048*Math.sin(t*1.57))
    lantern(c,289,135,.56,.061*Math.sin(t*1.29+.52))
  })
  for(let i=0;i<45;i++){
    const a=i*9.823
    const x=((i*197+52*t+12*Math.sin(t+a))%1700)-42
    const y=34+((i*123+t*(17+i%6*3))%653)
    if (i%3) ellipse(c,x,y,1+i%2,.9,'#ffe3a2a4')
    else at(c,x,y,a+t*.53,()=>{
      ink(c,'M-9-1Q1-9 8-1Q2 5-9-1',i%2?'#f2704fb3':'#f7ac73b5')
    },.68+Math.cos(a+t*1.7)*.36,.67)
  }
}

export function makeBackdrop() {
  const back=document.createElement('canvas')
  back.width=W;back.height=H
  paintStage(back.getContext('2d'))
  return back
}
