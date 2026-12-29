import { spawn } from 'node:child_process'
import { mkdtemp,rm,access } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { listen } from '../serve.mjs'


async function browser() {
  const homes=[process.env.PROGRAMFILES,process.env['PROGRAMFILES(X86)'],process.env.LOCALAPPDATA].filter(Boolean)
  const locations=process.env.CHROME_BIN?[process.env.CHROME_BIN]:[
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome','/usr/bin/google-chrome-stable',
    ...homes.flatMap(p=>[join(p,'Google/Chrome/Application/chrome.exe'),join(p,'Microsoft/Edge/Application/msedge.exe')])]
  for(const exe of locations) {
    try {await access(exe);return exe} catch { /* next local browser */ }
  }
  throw Error('Chrome/Chromium required for browser checks. Set CHROME_BIN to its executable path.')
}
export async function testBrowser() {
  const exe=await browser()
  let done
  const completed=new Promise(yes=>{done=yes})
  const host=await listen(0,false,done)
  let child,timeout,stopped
  const dir=await mkdtemp(join(tmpdir(),'opera-check-'))
  try {
    const args=['--headless','--disable-gpu','--no-first-run','--disable-background-networking',
      '--no-default-browser-check','--disable-component-update','--disable-sync','--disable-extensions',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--user-data-dir='+dir,
      '--window-size=1440,940','--hide-scrollbars','--disable-renderer-backgrounding',
      '--disable-background-timer-throttling','--disable-backgrounding-occluded-windows',
      host.origin+'/tests/browser.html?verify']
    child=spawn(exe,args,{stdio:'ignore'})
    stopped=new Promise(yes=>{
      child.once('error',e=>yes('launch error '+e.message))
      child.once('exit',code=>yes('browser closed '+code))
    })
    // Use real requestAnimationFrame time. A virtual-time budget can finish before any paint.
    const report=await Promise.race([completed,stopped,new Promise(yes=>{
      timeout=setTimeout(()=>yes('timeout after 95 seconds'),95000)
    })])
    if (!report.startsWith('PASS ')) throw Error('browser: '+report)
    return report
  } finally {
    clearTimeout(timeout)
    if (child && child.exitCode===null && !child.killed) {
      child.kill()
      const force=setTimeout(()=>child.kill('SIGKILL'),3500)
      await stopped
      clearTimeout(force)
    }
    await host.close()
    await rm(dir,{recursive:true,force:true,maxRetries:6,retryDelay:140})
  }
}
