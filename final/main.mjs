import { mount } from '../art/scene.mjs'
import { player } from '../art/players.mjs'
import { title } from '../art/title.mjs'
import { initial, makeReferee, BeatClock, ready } from './engine.mjs'
import { Mirror, Rival, PRESETS, train, fightStep, opening, goalName, verdict, ROUND_STEPS, roundCount } from './modes.mjs'

const $=id=>document.getElementById(id)
const homeState=initial(opening)
function showHome(c,ms,quiet) {
  title(c)
  for(const i of [0,1]) player(c,{x:i?1223:377,y:695,dir:i?-1:1,scale:1.47,
    f:homeState.p[i],i,hero:true,reduced:quiet,ms})
}
import { drawDuel, names, explain, eventName } from './view.mjs'
import { btn, hud, editor, readLab, writeLab, currentPreset, tape, fightDeck, mirrorDeck, guide } from './layout.mjs'
import { Foley } from './sound.mjs'

function boot(P) {
  const step=makeReferee(P.Geom.Rectangle.Contains)
  const app=$('frame'), panel=$('panel'), dialog=$('dialog'), clock=new BeatClock(), audio=new Foley()
  let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let grid=true,mode='home',sheet='',paused=false,stock=null,over=false
  let s=homeState,frames=[],cursor=0,playing=false,bot=null,mirror=null,plan=null
  let closing=0, pending='-',busy=false
  // Keep physical keys and contacts independent, even if they mean the same direction.
  const held=new Map()
  const clear=()=>{ held.clear();pending='-' }
  const report=message=>{ $('notice').textContent=message }
  const set=(id,value)=>{
    const el=$(id),v=String(value)
    if(el.textContent!==v) el.textContent=v
  }
  $('hud').innerHTML=hud()
  function quiet(value) {
    reduced=value
    document.body.classList.toggle('still',reduced)
  }
  quiet(reduced)
  function close() {
    if (dialog.open) dialog.close()
    sheet=''
    clock.reset();clear()
  }
  function popup(id,content) {
    clear();clock.reset()
    sheet=id
    dialog.innerHTML=content
    if (!dialog.open) dialog.showModal()
  }
  function summary(title,copy,actions) {
    return '<h2>'+title+'</h2><p>'+copy+'</p><div class="dialogButtons">'+actions+'</div>'
  }
  function help() {
    popup('guide',guide()+'<div class="dialogButtons">'+btn('close','知道了','hot')+'</div>')
  }
  function settings() {
    popup('settings','<h2>设置</h2><div class="settings">'+
      '<label><input type="checkbox" id="fx" '+(audio.enabled?'checked':'')+'> 打击音效</label>'+
      '<label><input type="checkbox" id="motion" '+(reduced?'checked':'')+'> 减少动态效果</label>'+
      '<label><input type="checkbox" id="tiles" '+(grid?'checked':'')+'> 对战显示格尺与判定范围</label></div>'+
      '<p>训练、回看和镜像始终标出有效格。减少动态效果会停下花瓣和待机起伏，保留判招所需的姿势变化。</p>'+
      '<div class="dialogButtons">'+btn('close','完成','hot')+'</div>')
  }
  function pause() {
    if(mode!=='fight'||over||s.end) return
    paused=true
    if(sheet) return
    popup('pause',summary('中场休息','进度已暂停。继续后从原来的步号开始。',btn('resume','继续','hot')+
      btn('again','重试')+btn('home','返回戏台')))
  }
  function resume() { close();paused=false;clock.reset() }
  function result() {
    over=true;playing=false
    const last=s.last?.kind
    const why=s.timed?'时间到，比较剩余体力':last==='trade'?'双方同时命中':last==='riposte'?'亮相接住最后一招':'最后一招先中'
    const title=s.end==='A'?'甲胜 · 丹朱':s.end==='B'?'乙胜 · 点翠':'平局'
    popup('result',summary(title,why+'。甲余 '+s.p[0].hp+'，乙余 '+s.p[1].hp+'。共 '+roundCount(frames.length)+' 步。'+
      (frames.length>ROUND_STEPS?'回看另含 '+(frames.length-ROUND_STEPS)+' 步击停收尾。':'')+
      (s.end==='B'?'试着先在四格外观察，长棍打不到贴身的一格。':''),
      btn('again','再战','hot')+btn('review','逐帧回看')+btn('mirror','镜像挑战')+btn('home','返回戏台')))
  }
  function enter(next) {
    close();paused=false;over=false;busy=false;stock=null;playing=false;closing=0
    mode=next;frames=[];cursor=0;plan=null;mirror=null;bot=null
    app.dataset.mode=mode;report('')
    const home=mode==='home'
    $('home').hidden=!home;$('back').hidden=home
    $('hud').hidden=panel.hidden=home
    $('pause').hidden=mode!=='fight'
    $('pause').disabled=false
    if(home) {s=homeState;panel.replaceChildren();return}
    if(mode==='fight') {
      s=initial(opening);bot=new Rival()
      panel.innerHTML=fightDeck()
      report('登台对战。你是左侧红色武生甲。')
    } else if(mode==='train') {
      panel.innerHTML=editor()+tape(true)
      refreshLab();return
    } else if(mode==='mirror') {
      panel.innerHTML=mirrorDeck()
      resetMirror(new Mirror(step));return
    } else throw Error('unknown scene')
    update()
  }

  function refreshLab(spec=readLab()) {
    playing=false;clock.reset()
    writeLab(spec);currentPreset(spec)
    const bad=spec.a===spec.b
    $('labError').hidden=!bad
    $('labError').textContent=bad?'两人不能站在同一格。请调整站位，画面保留上次有效交锋。':''
    if (bad) {
      if (frames.length) reelUpdate()
      for (const el of panel.querySelectorAll('#deck button:not([data-act="fight"]):not([data-act="mirror"]),#deck input,#deck select')) el.disabled=true
      return
    }
    for(const el of panel.querySelectorAll('#deck button,#deck input,#deck select')) el.disabled=false
    frames=train(step,spec)
    const contact=frames.findIndex(x=>x.event)
    seek(contact>=0?contact:Math.min(frames.length-1,Math.max(spec.atA,spec.atB)+5))
  }
  function seek(index) {
    if (!frames.length) return
    cursor=Math.max(0,Math.min(frames.length-1,index))
    s=frames[cursor]
    if (cursor===frames.length-1) playing=false
    update()
  }
  function scrub(index) { playing=false;clock.reset();seek(index) }
  function togglePlay() {
    if(!frames.length || $('timeline').disabled) return
    if(cursor===frames.length-1) seek(0)
    playing=!playing;clock.reset();update()
  }
  function review() {
    if(!frames.length||stock||busy||(mode==='fight'&&s.end&&!over)) return
    const was=mode
    stock={mode,frames,s,cursor,plan,over}
    mode='review';app.dataset.mode=mode;close();paused=false
    plan=null;playing=false;report('逐帧回看')
    panel.innerHTML=tape(false);$('pause').hidden=true
    seek(was==='mirror'?0:(s.last?.t??frames.length-1))
  }
  function exitTape() {
    if (!stock) return
    const old=stock;stock=null;playing=false
    ;({ mode,frames,s,cursor,plan,over }=old)
    app.dataset.mode=mode;clock.reset();clear()
    if (mode==='fight') {
      panel.innerHTML=fightDeck();$('pause').hidden=false
      update()
      if(over) result()
      else pause()
    } else {
      panel.innerHTML=mirrorDeck();update()
    }
  }
  function reelUpdate() {
    const i=frames.length-1
    $('timeline').max=String(i)
    $('timeline').value=String(cursor)
    const hasContact=frames.some(f=>f.event)
    panel.querySelector('[data-act="prev"]').disabled=cursor===0
    panel.querySelector('[data-act="next"]').disabled=cursor===i
    panel.querySelector('[data-act="impact"]').disabled=!hasContact
    panel.querySelector('[data-act="play"]').textContent=playing?'暂停':cursor===i?'重放':'播放'
    const label='第 '+s.t+' / '+i+' 步'
    const commands=['甲','乙'].map((who,k)=>who+'输入'+names[s.input[k]]+'，接受'+names[s.accepted[k]]).join('。')
    $('timeline').title=commands
    $('timeline').setAttribute('aria-valuetext',label+'。'+commands)
    set('count',label)
    set('status0','甲　'+explain(s,0))
    set('status1','乙　'+explain(s,1))
    const evt=s.event?eventName[s.event.kind]:s.end?verdict(s):s.last&&s.t-s.last.t<=4?eventName[s.last.kind]:
      '相距 '+Math.abs(s.p[1].x-s.p[0].x)+' 格'
    set('event',evt+'　·　击停 '+s.stop+'/4')
  }

  function resetMirror(rehearsal) {
    clear();clock.reset()
    mirror=rehearsal;busy=false;cursor=-1
    report(mirror.side===1?'第一幕，向右起步':'第二幕，向左起步，复演'+goalName[mirror.target])
    frames=mirror.frames;s=mirror.state
    update()
  }
  function beat(key) {
    if(!mirror||busy||mirror.result) return
    const start=mirror.next
    if(!mirror.beat(key)) return
    audio.play(key==='-'?'tick':key)
    cursor=start
    s=frames[cursor]
    if (mirror.result && frames.length>cursor+1) {
      busy=true;clock.reset()
    }
    update()
  }
  function mirrorUpdate() {
    const right=mirror.side<0,done=mirror.result&&!busy
    const next=busy?s.t:mirror.next
    const wanted=right?goalName[mirror.target]:'同帧互击或末帧防反'
    const direction=right?'向左 ←':'向右 →'
    set('actTitle',right?'第二幕　换边复演':'第一幕　迎棍')
    let line=next===0?'你是红色的甲。先'+direction+' 靠近一步，站到相距两格。':
      next<4?'用「空一拍」走到第 4 步，等乙出长棍。':
        next===4?'乙这一步出长棍，第 9 步打到。先空一拍。':
        right?(mirror.target==='trade'?'照上一幕，第 6 步按 Q 快手。':'照上一幕，第 7 步按 P 亮相。'):
        '第 6 步用 Q 同击，或第 7 步用 P 接住最后一帧。'
    if(next>7) line='这一拍已过。亮相仍能接住长棍，但达不到末帧要求。可按 R 重试。'
    if(busy) line='正在演完这一招，留意第 9 步。'
    if(done) line=mirror.result.reason || (right?'两边都完成了「'+wanted+'」。换位不改变胜负。':'成功打出「'+goalName[mirror.result.kind]+'」。下一幕反向起步，再演一次。')
    set('tip',line)
    const trace=[]
    for(let t=0;t<=9;t++) {
      const f=frames[t],sent=f && t<=s.t
      const mark=sent && f.accepted[0]!=='-'?f.accepted[0]==='R'?'→':f.accepted[0]==='L'?'←':f.accepted[0]:t===4?'棍':t===9?'判':t
      trace.push('<span class="'+(t===next&&!done?'current':sent?'done':'')+'">'+mark+'</span>')
    }
    $('beats').innerHTML=trace.join('')
    set('objective',wanted)
    set('now',done?'判定在第 '+(s.last?.t??'—')+' 步':busy?'第 '+s.t+' 步':'下一步　'+next)
    set('mirrorEvent',done?(mirror.result.ok?(right?'双面皆成':'换边再演'):'再试一次'):
      s.event?eventName[s.event.kind]:s.stop?'击停 '+s.stop+'/4':'相距 '+Math.abs(s.p[0].x-s.p[1].x)+' 格')
    $('turns').hidden=!!done
    $('finish').hidden=!done
    for (const el of panel.querySelectorAll('[data-key]')) {
      const arrow=['L','R'].includes(el.dataset.key)
      el.disabled=busy||arrow!==(next===0)
    }
    panel.querySelector('[data-act="wait"]').disabled=busy
    if (done) {
      $('finish').innerHTML=(mirror.result.ok?right?btn('fight','登台对战','hot'):btn('flip','换边复演','hot'):'')+btn('review','逐帧回看')
      report(line)
    }
  }

  function tickFight() {
    if (over || s.end&&!s.stop) return false
    const rival=bot.choose(s)
    const directions=[...held.values()]
    const left=directions.includes('L'),right=directions.includes('R')
    const own=pending!=='-'?pending:left===right?'-':left?'L':'R'
    pending='-'
    s=fightStep(step,s,[own,rival]);plan=bot.after(s)
    frames.push(s)
    if(s.event) audio.play(s.event.kind)
    else if(s.accepted.some(k=>'QHP'.includes(k))) audio.play(s.accepted.find(k=>'QHP'.includes(k)))
    else if(s.accepted[0]!=='-') audio.play('step')
    if(s.end&&!s.stop) { closing=performance.now()+510; clear() }
    update()
    return !closing
  }
  function fightUpdate() {
    const d=Math.abs(s.p[0].x-s.p[1].x),can=ready(s,0)
    let message='相距 '+d+' 格　·　'+(d>4?'先靠近对手':d>2?'长棍够得到':d===2?'两招都能打到':'贴身用快手')
    if(s.last && s.t-s.last.t<18) message=eventName[s.last.kind]+'　甲 −'+s.last.damage[0]+'　乙 −'+s.last.damage[1]
    if(plan) message='乙将出'+names[plan.key]+'　·　'+(plan.key==='H'?'贴身可避开，或亮相防反':plan.key==='P'?'等对手收势':'退到三格外可避开')
    if(s.end) message=verdict(s)
    set('callout',message)
    set('playerState','甲　'+explain(s,0))
    set('opponentState','乙　'+explain(s,1))
    set('fightEvent',s.stop?'击停 '+s.stop+'/4':can?'可出招':s.end?'终局':'收势中')
    for(const el of panel.querySelectorAll('[data-key]')) {
      const key=el.dataset.key
      const canAct=can && (!['L','R'].includes(key)||s.p[0].stride<=1)
      if(el.dataset.ready!==String(canAct))el.dataset.ready=String(canAct)
    }
    $('pause').disabled=!!s.end
    panel.querySelector('[data-act="review"]').disabled=!frames.length||!!s.end
  }
  function update() {
    if (mode==='home') return
    for(const [i,p] of s.p.entries()) {
      set('hp'+i,p.hp+' / '+p.max)
      const bar=$('bar'+i)
      if (bar.dataset.value!==p.hp+'/'+p.max) {
        bar.style.width=p.hp*100/p.max+'%'
        bar.parentElement.style.setProperty('--units',p.max)
        bar.dataset.value=p.hp+'/'+p.max
      }
    }
    const match=mode==='fight'
    set('counterText',match?Math.max(0,Math.ceil((ROUND_STEPS-s.t-1)/60)):mode==='mirror'&&!busy&&!mirror.result?mirror.next:Math.max(s.t,0))
    set('counterSub',match?'秒':s.t>=ROUND_STEPS?'收尾帧':mode==='mirror'&&!busy&&!mirror.result?'待选步':'步')
    if (match) fightUpdate()
    if (mode==='train'||mode==='review') reelUpdate()
    if (mode==='mirror') mirrorUpdate()
  }
  function advance(ms) {
    if (mode==='home'||paused||sheet) return
    if(mode==='fight') {
      if (closing) {
        if(!over && ms>=closing) result()
      } else clock.tick(ms,tickFight)
    } else if (mode==='mirror'&&busy) {
      clock.tick(ms,()=>{
        s=frames[++cursor]
        if (s.event) audio.play(s.event.kind)
        if(cursor===frames.length-1) busy=false
        update()
        return busy
      },8)
    } else if (playing) {
      clock.tick(ms,()=>{seek(cursor+1);return playing},Number($('speed').value))
    }
  }

  function command(key,source=null) {
    if (sheet) return
    if(mode==='mirror') beat(key)
    if(mode!=='fight'||paused||over||closing||s.end) return
    // Direction is a live level. An edge pressed and released in hitstop never queues.
    if (source!==null && (key==='L'||key==='R')) held.set(source,key)
    // Even during hitstop, send the sampled edge to that frozen frame for the tape.
    // tickFight clears pending before the referee discards it, so it cannot transfer.
    if (pending==='-' || key==='Q'||key==='H'||key==='P') pending=key
  }
  function retry() {
    if (mode==='fight') enter('fight')
    else if (mode==='mirror') resetMirror(mirror.retry())
    else if (mode==='train') refreshLab()
    else if (mode==='review') scrub(0)
  }
  function action(act) {
    switch(act) {
      case 'home':case 'train':case 'fight':case 'mirror': enter(act);break
      case 'back':enter('home');break
      case 'again':retry();break
      case 'fresh':resetMirror(new Mirror(step));break
      case 'flip':resetMirror(mirror.flip());break
      case 'wait':beat('-');break
      case 'review':review();break
      case 'exitTape':exitTape();break
      case 'prev':scrub(cursor-1);break
      case 'next':scrub(cursor+1);break
      case 'restartTape':scrub(0);break
      case 'impact':{
        const at=frames.findIndex(f=>f.t>cursor && f.event)
        scrub(at<0?frames.findIndex(f=>f.event):at);break
      }
      case 'play':togglePlay();break
      case 'swap':{
        const lab=readLab()
        refreshLab({...lab,a:lab.b,b:lab.a});break
      }
      case 'pause':pause();break
      case 'resume':resume();break
      case 'guide':help();break
      case 'close':escapeSheet();break
      case 'settings':settings();break
      case 'sound':toggleSound(!audio.enabled);break
      default: if(act?.startsWith('lab-')) refreshLab(PRESETS[act.slice(4)])
    }
  }
  function toggleSound(v) {
    audio.enabled=v
    if (v) audio.unlock()
    $('sound').setAttribute('aria-pressed',String(audio.enabled))
  }
  app.addEventListener('pointerdown',e=>{
    if (e.button!==0) return
    audio.unlock()
    const target=e.target.closest('button[data-key]')
    if (!target || target.disabled || mode!=='fight' || sheet) return
    target.setPointerCapture(e.pointerId)
    command(target.dataset.key,e.pointerId)
  })
  for(const evt of ['pointerup','pointercancel','lostpointercapture'])
    window.addEventListener(evt,e=>held.delete(e.pointerId),true)
  app.addEventListener('click',e=>{
    const button=e.target.closest('button')
    if (!button || button.disabled) return
    audio.unlock()
    if(button.dataset.key) {
      if(mode!=='fight'||e.detail===0) command(button.dataset.key)
    } else {
      action(button.dataset.mode||button.dataset.act||button.id)
      audio.play('tick')
    }
  })
  app.addEventListener('input',e=>{
    if(e.target.id==='timeline') scrub(Number(e.target.value))
  })
  app.addEventListener('change',e=>{
    const item=e.target
    if(item.closest('#lab')) refreshLab()
    if(item.id==='speed') clock.reset()
    if(item.id==='motion') quiet(item.checked)
    if(item.id==='tiles') grid=item.checked
    if(item.id==='fx') toggleSound(item.checked)
  })
  function escapeSheet() {
    if(sheet==='pause') resume()
    else if(sheet==='result') enter('home')
    else {
      close()
      if (paused) pause()
    }
  }
  dialog.addEventListener('close',()=>{
    if (!dialog.open && sheet) escapeSheet()
  })
  dialog.addEventListener('cancel',e=>{e.preventDefault();escapeSheet()})
  const mapped={KeyA:'L',ArrowLeft:'L',KeyD:'R',ArrowRight:'R',KeyQ:'Q',KeyH:'H',KeyP:'P'}
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey||e.isComposing) return
    const key=e.code
    if(sheet) {
      if(key==='KeyR'&&['pause','result'].includes(sheet)&&!e.repeat) retry()
      return
    }
    const reelShortcut=e.target.id==='timeline' && (key==='KeyR'||key==='Space')
    if (e.target.matches?.('select,input') && !reelShortcut && key!=='Escape') return
    const mappedKey=mapped[key]
    if(e.repeat && mappedKey) { e.preventDefault();return }
    if(e.repeat) return
    if(key==='Escape') {
      e.preventDefault()
      if(mode==='fight') pause()
      else if(mode==='review') exitTape()
      else if (mode!=='home') enter('home')
      return
    }
    audio.unlock()
    if(key==='KeyR'&&mode!=='home') {retry();return}
    if(mode==='home') {
      if (key==='Digit1') enter('train')
      if (key==='Digit2'||key==='Enter'&&!e.target.closest('button')) enter('fight')
      if (key==='Digit3') enter('mirror')
    } else if(mode==='fight'||mode==='mirror') {
      if (mappedKey) {e.preventDefault();command(mappedKey,key)}
      if (mode==='mirror'&&key==='Space'&&!mirror.result) { e.preventDefault();beat('-') }
    } else if(!$('timeline').disabled) {
      if(key==='Space') {e.preventDefault();togglePlay()}
      else if(key==='ArrowLeft'||key==='ArrowRight') {e.preventDefault();scrub(cursor+(key==='ArrowLeft'?-1:1))}
    }
  })
  window.addEventListener('keyup',e=>held.delete(e.code))
  const blur=()=>{clear();clock.reset();if (mode==='fight') pause()}
  window.addEventListener('blur',blur)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)blur();else clock.reset()})
  enter('home')
  return {advance,reduced:()=>reduced,paint(c,ms) {
    if(mode==='home') showHome(c,ms,reduced)
    else drawDuel(c,s,{ms,quiet:reduced,grid:grid||mode!=='fight',plan,history:mode!=='fight'})
  }}
}

mount('stage',boot)
