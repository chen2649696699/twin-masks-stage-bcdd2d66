// No shortcut into game state. All actions pass through the pages' public controls.
import { grid } from './grid.mjs'
const frame=document.querySelector('iframe'), out=document.querySelector('#report')
const notes=[],errors=[]
const show=s=>{out.textContent=s+' '+notes.join(' | ')}
const record=s=>{notes.push(s);show('RUNNING')}
const doc=()=>frame.contentDocument
const q=sel=>doc()?.querySelector(sel)
const val=sel=>q(sel)?.textContent
const mode=()=>q('#frame')?.dataset.mode
const check=(v,reason)=>{if(!v) throw Error(reason)}
const defer=n=>new Promise(r=>setTimeout(r,n))
async function until(fn,label,limit=4000) {
  const end=performance.now()+limit
  while(!fn()){
    if(performance.now()>end) throw Error('timeout '+label+' '+(mode()||'')+' '+(val('#mirrorEvent')||'')+' '+(val('#count')||'')+' '+(val('[data-act=play]')||''))
    if(errors.length) throw Error(errors[0])
    await defer(16)
  }
}
function tap(descriptor) {
  const selector=descriptor.startsWith('#')||descriptor.startsWith('[')?descriptor:'[data-act="'+descriptor+'"]'
  const b=(q('dialog[open]') || doc()).querySelector(selector)
  check(b && !b.disabled && b.getClientRects().length>0,'control unavailable '+selector+' in '+(val('dialog[open] h2') || mode()))
  b.click()
}
function send(phase,code,repeat=false,target=doc().body) {
  const win=frame.contentWindow
  target.dispatchEvent(new win.KeyboardEvent(phase,{key:code,code,repeat,bubbles:true,cancelable:true}))
}
const key=(code,target)=>{ send('keydown',code,false,target);send('keyup',code,false,target) }
const change=(sel,v,input=false)=>{
  const el=q(sel)
  el.value=String(v)
  el.dispatchEvent(new frame.contentWindow.Event(input?'input':'change',{bubbles:true}))
}
function pixels(side) {
  const cv=q('#stage canvas')
  check(cv?.width===1600&&cv?.height===900,'stage dimensions')
  const data=cv.getContext('2d').getImageData(0,0,1600,900).data
  const bins=new Set()
  let red=0,jade=0
  for (let y=220;y<680;y+=4) for(let x=80;x<1520;x+=4) {
    const p=4*(y*1600+x),r=data[p],g=data[p+1],b=data[p+2]
    if(x>=240 && x<=505 && y>325 && r>144 && r-g>95 && b<88) red++
    if(x>=1095 && x<=1360 && y>325 && g>110 && g-r>55 && b-r>44) jade++
    bins.add((r>>4)*256+(g>>4)*16+(b>>4))
  }
  check(bins.size>110,'empty painting '+bins.size)
  if(side==='final') check(red>160&&jade>210,'actors missing '+red+' '+jade)
}
async function open(page) {
  const loaded=new Promise(r=>frame.addEventListener('load',r,{once:true}))
  frame.src='../'+page+'/'
  await loaded
  frame.contentWindow.addEventListener('error',e=>errors.push(e.message))
  frame.contentWindow.addEventListener('unhandledrejection',e=>errors.push(String(e.reason)))
  await until(()=>q('#stage')?.dataset.ready==='yes',page+' boot')
  await defer(130)
  check(frame.contentWindow.Phaser?.VERSION==='3.90.0','wrong Phaser')
  check(q('#boot')?.hidden,'startup mask')
  pixels(page)
}
function localOnly(page) {
  const refs=frame.contentWindow.performance.getEntriesByType('resource')
  for(const r of refs) {
    const u=new URL(r.name)
    if (u.protocol==='data:'||u.protocol==='blob:') continue
    check(u.origin===location.origin,'offsite load')
    check(r.responseStatus===undefined||r.responseStatus===200,'asset '+u.pathname)
    if(page==='starter')check(!/^\/(final|tests|fixtures|evidence)\//.test(u.pathname),'reference leaked')
  }
}
function fitted(width,height) {
  frame.style.width=width+'px'; frame.style.height=height+'px'
  const bounds=doc().documentElement.scrollWidth
  check(bounds<=width+1,'horizontal overflow '+mode()+' '+width+' got '+bounds)
  for(const ctl of doc().querySelectorAll('button,input,select')) {
    if(!ctl.getClientRects().length||ctl.closest('dialog:not([open])')) continue
    const r=ctl.getBoundingClientRect()
    check(r.left>=-1&&r.right<=width+1,'control offscreen '+mode()+' '+width+' '+(ctl.id||ctl.textContent))
  }
}
function viewportChecks() {
  for(const [w,h] of [[390,844],[320,710],[844,390],[1024,768],[1280,720]])fitted(w,h)
}
async function starter() {
  await open('starter')
  key('ArrowRight');check(q('output').value.includes('甲 5 格'),'starter movement')
  tap('#who');tap('[data-key="L"]');tap('[data-key="P"]')
  check(q('output').value.includes('乙 7 格')&&q('output').value.includes('- / P'),'starter selection')
  tap('[data-key="reset"]');check(q('output').value.includes('输入 0'),'starter reset')
  viewportChecks();localOnly('starter')
  record('starter input+reset')
}
async function lab() {
  await open('final')
  check(mode()==='home','home');viewportChecks()
  tap('#guide');check(q('dialog').open&&val('dialog').includes('长棍'),'guide');tap('close')
  tap('#settings');tap('#motion');tap('close')
  check(doc().body.classList.contains('still'),'motion')
  tap('#sound');check(q('#sound').getAttribute('aria-pressed')==='false','mute')
  tap('[data-mode="train"]')
  check(mode()==='train' && val('#hp0')==='1 / 4' && val('#hp1')==='2 / 4','T1 trade')
  check(val('#count').includes('第 9 ') && val('#event').includes('互击'),'T1 frame')
  viewportChecks()
  tap('lab-reach');check(val('#hp1')==='4 / 4','T1 range')
  tap('lab-draw');check(val('#hp0')==='0 / 2' && val('#hp1')==='0 / 2','T1 draw')
  tap('lab-last');check(val('#status1').includes('末帧')&&val('#event').includes('防反'),'T2 end')
  tap('lab-early');check(val('#hp0')==='4 / 4'&&val('#hp1')==='2 / 4','T2 early')
  change('#atB',9)
  check(val('#event').includes('防反')&&val('#status1').includes('1/3')&&val('#hp0')==='2 / 4','T2 current')
  change('#atB',7);change('#moveA','-')
  check(q('[data-act=impact]').disabled&&val('#hp0')==='4 / 4'&&val('#hp1')==='4 / 4','T2 empty guard')
  tap('lab-trade')
  for(let j=3;j>=0;j--) {
    tap('next')
    check(val('#event').includes('击停 '+j+'/4')&&val('#hp0')==='1 / 4'&&val('#hp1')==='2 / 4','T3 stop '+j)
  }
  tap('next');check(val('#counterText')==='14','T3 resume')
  tap('prev');tap('impact')
  check(val('#counterText')==='9'&&val('#hp0')==='1 / 4'&&val('#hp1')==='2 / 4','T3 rewind')
  tap('swap');check(q('#a').value==='7'&&val('#hp0')==='1 / 4','swap')
  change('#a',5)
  check(!q('#labError').hidden && q('#timeline').disabled,'overlap accepted')
  change('#a',0);change('#b',2);change('#hpA',8);change('#atA',0);change('#atB',0)
  check(q('#labError').hidden && val('#hp0')==='8 / 8' && val('#counterText')==='3','editable start')
  change('#moveA','P');change('#moveB','P')
  check(q('[data-act=impact]').disabled,'dry')
  change('#timeline',2,true);check(val('#counterText')==='2','scrub')
  key('Space',q('#timeline'))
  check(val('[data-act=play]')==='暂停','play from focused slider')
  change('#a',2)
  check(q('#timeline').disabled && val('[data-act=play]')==='播放','invalid edit stops playback')
  tap('lab-last');tap('restartTape');change('#speed',1);tap('play')
  await until(()=>val('[data-act=play]')==='重放','playback')
  tap('impact');check(val('#event').includes('防反'),'review non-destructive')
  record('T1-3 training seek+play')
  const totals=grid(frame.contentWindow.Phaser.Geom.Rectangle.Contains)
  check(totals.cases===5616&&totals.mirrored===5616,'browser matrix')
  record('T4-5 Phaser 5616+5616')
}

async function match() {
  tap('fight')
  check(mode()==='fight','from training')
  viewportChecks()
  const win=frame.contentWindow
  tap('#guide')
  win.dispatchEvent(new win.Event('blur'))
  tap('close')
  check(q('dialog').open && q('[data-act=resume]'),'lost focus with help open')
  tap('resume')
  send('keydown','KeyA');send('keydown','ArrowLeft');send('keyup','ArrowLeft')
  await until(()=>val('#callout').startsWith('相距 6 格'),'independent direction sources')
  send('keyup','KeyA')
  tap('again')
  key('KeyH')
  win.dispatchEvent(new win.Event('blur'))
  check(q('dialog').open,'blur pause')
  tap('resume')
  send('keydown','KeyH',true)
  await until(()=>val('#callout').startsWith('乙将出'),'opponent announcement')
  check(val('#hp1')==='9 / 9','stale attack or repeated key')
  record('T6 focus+controls')
  tap('#pause');check(q('dialog').open,'pause')
  const frozen=val('#hp0');await defer(120)
  check(frozen===val('#hp0'),'pause drift')
  tap('resume')
  await until(()=>!q('[data-act=review]').disabled,'fight clocks')
  tap('review');check(mode()==='review','review snapshot')
  tap('exitTape');check(q('dialog').open,'paused after readback')
  tap('again');check(val('#hp0')==='9 / 9'&&val('#hp1')==='9 / 9','retry')
  // Tap once inside hitstop. It must be recorded AND rejected, never deferred.
  let sent=false
  const observer=new win.MutationObserver(()=>{
    if (!sent && val('#fightEvent').includes('击停')) {sent=true;key('KeyQ')}
  })
  observer.observe(q('#fightEvent'),{childList:true,subtree:true})
  key('KeyH')
  try { await until(()=>sent && val('#callout').startsWith('乙将出'),'frozen edge') }
  finally { observer.disconnect() }
  tap('review')
  let sampled=0
  for(let i=0;i<4;i++) {
    tap('next')
    if(q('#timeline').title.includes('甲输入快手，接受空拍')) sampled++
  }
  check(sampled===1,'frozen input sample count')
  tap('exitTape');tap('again')
  record('T3 hitstop input recorded+rejected')
  // Play a whole bout through keyboard events. Both defeat and victory must have end controls.
  const beat=setInterval(()=>{if (mode()==='fight'&&!q('dialog').open)key('KeyH')},119)
  try {await until(()=>q('dialog')?.open,'bout result',18000)} finally {clearInterval(beat)}
  check(/胜|平局/.test(val('dialog')),'bout verdict')
  tap('review');tap('restartTape')
  check(val('#hp0')==='9 / 9'&&val('#hp1')==='9 / 9','initial frame')
  tap('impact');check(/单中|互击|防反/.test(val('#event')),'bout contact')
  const first=Number(val('#counterText'))
  tap('impact');check(Number(val('#counterText'))>first,'seek next contact')
  key('KeyR',q('#timeline'));check(val('#counterText')==='0','restart from focused slider')
  tap('exitTape');tap('again')
  check(q('[data-act=review]').disabled&&val('#hp1')==='9 / 9','stale round')
  tap('#back')
  record('T6 match pause+end+review+retry')
}
async function duel(first,when,keyCode,reason='') {
  key(first)
  for(let i=1;i<when;i++) key('Space')
  check(val('#counterText')===String(when),'step before input '+when)
  key(keyCode)
  await until(()=>!q('#finish').hidden,'mirror end')
  if(reason) {
    check(val('#tip').includes(reason),'failure explanation '+reason)
    check(!q('[data-act=flip]'),'invalid pass')
  }
}
async function mirror() {
  key('Digit3')
  check(mode()==='mirror','mirror entry')
  viewportChecks()
  await duel('ArrowLeft',7,'KeyP','方向')
  tap('again')
  await duel('ArrowRight',8,'KeyP','末帧')
  key('KeyR')
  await duel('ArrowRight',4,'KeyH','长棍')
  key('KeyR')
  await duel('ArrowRight',6,'KeyQ')
  tap('flip')
  await duel('ArrowLeft',7,'KeyP','复现')
  tap('again')
  check(val('#actTitle').includes('第二幕') && val('#counterText')==='0','act retained')
  await duel('ArrowLeft',6,'KeyQ')
  check(val('#mirrorEvent')==='双面皆成','trade both sides')
  tap('review');check(mode()==='review','mirror review');tap('impact')
  check(val('#event').includes('互击'),'recorded trade')
  tap('exitTape')
  check(val('#notice').includes('同帧互击'),'mirror narration after review')
  tap('fresh')
  tap('[data-key=R]');for (let i=1;i<7;i++) tap('wait')
  tap('[data-key=P]')
  await until(()=>!q('#finish').hidden,'first defence')
  tap('flip');await duel('ArrowLeft',7,'KeyP')
  check(val('#mirrorEvent')==='双面皆成','riposte both sides')
  tap('review');tap('impact')
  check(val('#status0').includes('末帧') && val('#hp1')==='2 / 4','recorded last')
  change('#speed',1);tap('restartTape');tap('play')
  await until(()=>val('[data-act=play]')==='重放','real speed mirror replay')
  tap('exitTape');tap('#back')
  check(mode()==='home','home restored')
  localOnly('final')
  record('T6 two solutions+bads+swap+replay')
}
try {
  await starter()
  await lab()
  await match()
  await mirror()
  check(!errors.length,errors[0])
  record('offline resources+5 viewports')
  show('PASS')
} catch(e) {
  show('FAIL '+(e.message||e))
}

if (location.search==='?verify') {
  await fetch('/tests/finished?report='+encodeURIComponent(out.textContent))
}
