import { mount } from '../art/scene.mjs'
import { ellipse,polygon,line,box } from '../art/brush.mjs'
import { initial,makeReferee } from './engine.mjs'

function boot(Phaser) {
  const step=makeReferee(Phaser.Geom.Rectangle.Contains)
  const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
  let state=initial(), picked=0
  const readout=document.getElementById('readout')
  function display() {
    readout.value='操纵'+['甲','乙'][picked]+'　·　甲 '+state.p[0].x+' 格　乙 '+state.p[1].x+
      ' 格　·　输入 '+Math.max(0,state.t+1)+' 次　'+state.input.join(' / ')
  }
  function apply(key) {
    if (key==='Tab') picked=1-picked
    else if(key==='reset'){state=initial();picked=0}
    else state=step(state,picked?[ '-',key ]:[ key,'-' ])
    display()
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-key]')
    if(button) apply(button.dataset.key)
  })
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.repeat) return
    const key={ArrowLeft:'L',ArrowRight:'R',KeyQ:'Q',KeyH:'H',KeyP:'P',KeyR:'reset',KeyS:'Tab'}[e.code]
    if(key){e.preventDefault();apply(key)}
  })
  display()
  return {
    reduced:()=>quiet,advance(){},
    paint(c) {
      for (let x=200;x<=1400;x+=100) line(c,x,656,x,683,'#ffdb90aa',4)
      for(const [i,f] of state.p.entries()) {
        const x=200+f.x*100,hue=i?'#147b80':'#b13326'
        ellipse(c,x,666,57,14,'#120c1c91')
        box(c,x-11,480,22,184,'#251520')
        polygon(c,[[x,382],[x-41,420],[x-41,548],[x,588],[x+41,548],[x+41,420]],hue,'#ffd58a',5)
        c.fillStyle='#ffebc1';c.textAlign='center';c.font='bold 48px serif'
        c.fillText(i?'乙':'甲',x,504)
        if(i===picked) polygon(c,[[x-18,347],[x+18,347],[x,372]],'#ffd383','#271a21',3)
      }
    }
  }
}
mount('stage',boot)
