import { readFileSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { testCore } from './tests/core.mjs'
import { verifyTrace } from './tests/evidence.mjs'
import { testBrowser } from './tests/chromium.mjs'

const root=fileURLToPath(new URL('.',import.meta.url))
const local=path=>new URL(path,import.meta.url)
const required=['TwinMasks-Starter-1.0.zip','REQUIREMENTS.md','ENVIRONMENT.md','README.md','AGENT_PLAY.md','TRACE.csv',
  'STARTER.md','starter/index.html','starter/engine.mjs','starter/app.mjs','starter/starter.css',
  'final/index.html','final/main.mjs','final/modes.mjs','final/engine.mjs','final/layout.mjs',
  'final/play.css','final/view.mjs','final/sound.mjs','serve.mjs','art/scene.mjs','art/brush.mjs',
  'art/players.mjs','art/masks.mjs','art/title.mjs','art/stage.mjs','art/launch.js','art/crest.svg',
  'vendor/phaser.min.js','vendor/Contains.cjs','LICENSES/Phaser.txt','LICENSES/EventEmitter3.txt',
  'LICENSES/Original.md','SOURCES.csv','verify_sources.py','make_starter.py','tests/mutations.py',
  'design/CHANGES.md','design/AI_WORK.md','design/PLAYTEST.md','evidence/exchanges.json',
  'evidence/grid.csv','evidence/match.json','evidence/mirror.json','fixtures/exchanges.json',
  'tests/core.mjs','tests/oracle.mjs','tests/grid.mjs','tests/browser.html','tests/browser.mjs',
  'tests/chromium.mjs','tests/evidence.mjs','TwinMasks-Starter-1.0.zip',
  'evidence/stage.png','evidence/last-frame.png']
function inventory() {
  for (const path of required) {
    const info=statSync(local(path))
    if (!info.isFile() || !info.size) throw Error('empty required file '+path)
  }
  for (const [file,expected] of [
    ['phaser.min.js','e92ddef111ba42e92d316979c732311757093688ea1810591cb7aa2858eba7a7'],
    ['Contains.cjs','43cf63cd45f9b22a73251d9c1514bbe8282fa2426ec28810d1ec9cbec87f673e']
  ]) {
    const digest=createHash('sha256').update(readFileSync(local('vendor/'+file))).digest('hex')
    if(digest!==expected) throw Error('vendor digest '+file)
  }
  for (const entry of ['starter/index.html','final/index.html']) {
    const html=readFileSync(local(entry),'utf8')
    const links=[...html.matchAll(/(?:href|src)="([^"]+)"/g)].map(m=>m[1])
    if(!links.includes('../vendor/phaser.min.js'))throw Error(entry+' missing engine')
    for(const link of links) {
      const url=new URL(link,local(entry))
      if(url.protocol!=='file:' || !fileURLToPath(url).startsWith(root) || !statSync(url).isFile()) throw Error(entry+' bad asset '+link)
    }
  }
  console.log('PACKAGE OK  inputs, starter, final, rubric, traces, licenses, local Phaser 3.90.0')
}
function sources() {
  const result=spawnSync(process.env.PYTHON||'python3',['-IB','verify_sources.py'],{cwd:root,encoding:'utf8',timeout:20000})
  if (result.error) throw result.error
  if(result.status!==0) throw Error((result.stderr||result.stdout||'source verification').trim())
  console.log(result.stdout.trim())
}
async function verify() {
  const flag=process.argv[2]||'--all'
  if(process.argv.length>3 || !['--package','--core','--all'].includes(flag)) throw Error('usage: node verify.mjs [--package|--core]')
  if (flag!=='--core') inventory()
  if (flag!=='--package') {
    const r=testCore()
    verifyTrace(r)
    console.log('T1 T2 T3 OK  step 9 trade 1:2 / range 1:4 / draw 0:0 / last 2:4 / early 4:2 / current 2:4 / empty guard 4:4 / resume 14 / rewind 1:2')
    const m=r.coverage
    console.log('T4 OK  cases='+m.cases+' hit='+m.hit+' dry='+m.dry+' riposte='+m.riposte+' trade='+m.trade+' draws='+m.draws+' old-box-errors='+m.mutantDifferences)
    console.log('T5 OK  mirrored='+m.mirrored+' 30/60/120 Hz  identical states='+r.cadence.steps+'  60 s=3600 steps')
    console.log('T6 CORE OK  2 routes, 4 passes, 81 timed attempts, retry, wrong side, off-window, no stale input')
    console.log('TRACE OK  R1-T1 through R6-T6, 100 points mapped, 4 evidence files reproduced')
  }
  if (flag!=='--core') {
    sources()
    console.log('BROWSER '+await testBrowser())
  }
  console.log(flag==='--core'?'CORE PASS (no browser or inventory)':flag==='--package'?'PACKAGE PASS':'ALL PASS')
}
verify().catch(e=>{
  console.error('FAILED '+e.message)
  process.exitCode=1
})
