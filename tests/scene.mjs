const [which,width]=location.search.slice(1).split('&')
const frame=document.querySelector('iframe')
if(width && Number(width)>=320 && Number(width)<500) frame.style.width=Number(width)+'px'
const begin=performance.now()
function scene(){
  const doc=frame.contentDocument
  if(doc.querySelector('#frame')?.dataset.mode!=='home') {
    if(performance.now()-begin>4900)throw Error('startup timeout')
    return setTimeout(scene,30)
  }
  const click=sel=>doc.querySelector(sel).click()
  const mode=key=>click('[data-mode="'+key+'"]')
  const act=key=>click('[data-act="'+key+'"]')
  if(which==='fight'||which==='pause')mode('fight')
  if(which==='pause') click('#pause')
  if(which==='training'||which==='last'||which==='close') mode('train')
  if(which==='last')act('lab-last')
  if(which==='close'){
    const b=doc.getElementById('b')
    b.value=6;b.dispatchEvent(new Event('change',{bubbles:true}))
  }
  if(which==='mirror'||which==='step'){
    mode('mirror')
    if(which==='step'){
      click('[data-key="R"]')
      for(let i=0;i<5;i++)act('wait')
    }
  }
  if(which==='guide')click('#guide')
  if(which==='settings')click('#settings')
  document.body.dataset.scene=which
}
scene()
