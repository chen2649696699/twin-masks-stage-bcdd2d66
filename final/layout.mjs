import { names } from './view.mjs'
import { PRESETS } from './modes.mjs'
const el=id=>document.getElementById(id)
export const btn=(act,label,cls='')=>'<button type="button" data-act="'+act+'" class="'+cls+'">'+label+'</button>'
const options=(choices,index)=>choices.map(([n,v])=>'<option value="'+n+'"'+(String(n)===String(index)?' selected':'')+'>'+v+'</option>').join('')
const range=(lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>[lo+i,lo+i])
const picker=(id,name,keys,val)=>'<label>'+name+'<select id="'+id+'">'+options(keys,val)+'</select></label>'
const presets=[['trade','两格互击'],['reach','三格单中'],['draw','双方倒地'],['last','末帧防反'],['early','提前一拍']]
export function hud() {
  const wings=['甲 · 丹朱','乙 · 点翠'].map((name,i)=>
    '<div class="wing side'+i+'"><div class="caption"><b>'+name+'</b><span id="hp'+i+'"></span></div>'+
    '<div class="bar"><div id="bar'+i+'"></div></div></div>')
  return wings[0]+'<div id="counter"><b id="counterText"></b><small id="counterSub"></small></div>'+wings[1]
}
export function editor(data=PRESETS.trade) {
  const row=k=>'<div class="row line'+k+'"><b>'+(k==='A'?'甲':'乙')+'</b>'+
    picker(k.toLowerCase(),'站位',range(0,12),data[k.toLowerCase()])+
    picker('hp'+k,'体力',range(1,12),data['hp'+k])+
    picker('move'+k,'动作',['Q','H','P','-'].map(v=>[v,v+' '+names[v]]),data['move'+k])+
    picker('at'+k,'步号',range(0,60),data['at'+k])+'</div>'
  return '<div id="lab"><div class="presets">'+presets.map(([id,l])=>btn('lab-'+id,l)).join('')+
    btn('swap','换边 ↔')+'</div><div class="row-group">'+row('A')+row('B')+'</div>'+
    '<span id="labError" role="alert" hidden></span></div>'
}
export function readLab() {
  const spec={}
  for (const k of Object.keys(PRESETS.trade)) {
    const v=el(k).value
    spec[k]=k.startsWith('move')?v:Number(v)
  }
  return spec
}
export function writeLab(spec) {
  for(const [k,v] of Object.entries(spec)) el(k).value=String(v)
}
export function currentPreset(spec) {
  for(const [id] of presets) {
    const on=Object.entries(spec).every(([k,v])=>v===PRESETS[id][k])
    document.querySelector('[data-act="lab-'+id+'"]').setAttribute('aria-pressed',String(on))
  }
}
export function tape(isLab) {
  return '<div id="deck" class="reel"><div id="readout"><span id="status0"></span><b id="event"></b><span id="status1"></span></div>'+
    '<div class="transport">'+btn('restartTape','回起点')+btn('prev','‹ 上一步')+btn('play','播放','hot')+btn('next','下一步 ›')+
    '<label id="rateLabel">速度<select id="speed">'+options([[8,'1/8 ×'],[4,'1/4 ×'],[2,'1/2 ×'],[1,'1 ×']],isLab?8:1)+'</select></label>'+
    btn('impact','定位判定')+(isLab?btn('fight','去对战')+btn('mirror','去挑战'):btn('exitTape','返回'))+
    '</div><div class="timeline"><input type="range" id="timeline" min="0" max="1" value="0" aria-label="选择回放步号"><output id="count"></output></div></div>'
}
export const commands=['L','R','Q','H','P']
const actionName=['左移','右移','快手','长棍','亮相']
const keycap=['←','→','Q','H','P']
const notes=['一步','一步','1–2 格','2–4 格','防反']
const pad=(withWait=false)=>'<div class="pad">'+commands.map((cmd,i)=>'<button class="move" data-key="'+cmd+'" type="button"><kbd>'+keycap[i]+'</kbd><span>'+actionName[i]+'</span><small>'+notes[i]+'</small></button>').join('')+(withWait?btn('wait','空一拍 <kbd>空格</kbd>','hot'):'')+'</div>'
export function fightDeck() {
  return '<div class="callout fight" id="callout"></div><div id="deck" class="fight">'+
    '<div class="micro"><span id="playerState"></span><b id="fightEvent"></b><span id="opponentState"></span></div>'+
    '<div class="deckrow">'+pad()+btn('again','重试 <kbd>R</kbd>')+btn('review','回看')+'</div></div>'
}
export function mirrorDeck() {
  return '<div class="callout mirror"><b id="actTitle"></b><span id="tip"></span>'+
    '<div id="beats"></div></div><div id="deck" class="mirror"><div class="micro"><span id="objective"></span><b id="mirrorEvent"></b><span id="now"></span></div>'+
    '<div class="deckrow"><div id="turns">'+pad(true)+'</div><div id="finish" hidden></div>'+
    btn('again','重试 <kbd>R</kbd>')+btn('fresh','从头练')+'</div></div>'
}

export function guide() {
  return '<h2>招式谱</h2><p>你操纵朱红武生「甲」。朝向会自动调整，左右键始终按屏幕方向移动，两人不能穿身。</p>'+
    '<div class="movesheet"><div><kbd>Q</kbd> 快手 <em>伤 2</em><p>按下后第 3 步出拳，打 1–2 格。近身抢先手。</p></div>'+
    '<div><kbd>H</kbd> 长棍 <em>伤 3</em><p>按下后第 5 步点刺，打 2–4 格。贴身只有 1 格时会落空。</p></div>'+
    '<div><kbd>P</kbd> 亮相 <em>反 2</em><p>按下当步和随后两步有效。挡住攻击免伤并反击。</p></div></div>'+
    '<p>每秒 60 步。先中会打断对手，同步命中一起扣血。对手挨打后会试着防反同节奏的连招，稍等再出手。命中后双方击停 4 步，此时点按不缓存，持续按住方向可在恢复后移动。体力先空者输，同时倒地算平局。</p>'+
    '<p>训练可改两人的站位、体力、动作和步号。镜像挑战用空格逐拍推进，换边后重演同一招。对战按 Esc 暂停，R 重试。回看时用方向键逐步，空格播放或暂停。</p>'
}
