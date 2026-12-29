// The provided preview is a positioning jig, not a scored bout.
export function initial({a=4,b=8,hpA=4,hpB=4}={}) {
  return {t:-1,p:[{x:a,hp:hpA},{x:b,hp:hpB}],stop:0,event:null,end:'',input:['-','-']}
}
export function makeReferee(contains) {
  // TODO R1–R4: implement simultaneous movement, zones, timing, hitstop and interruption.
  // 'contains' is Phaser.Geom.Rectangle.Contains. Remember that its borders are inclusive.
  return (before,keys)=>{
    const p=before.p.map(f=>({...f}))
    for(const i of [0,1]) {
      const dx=keys[i]==='L'?-1:keys[i]==='R'?1:0
      const x=p[i].x+dx
      if (x!==p[1-i].x && x>=0 && x<=12) p[i].x=x
    }
    return {...before,t:before.t+1,input:[...keys],p}
  }
}
// TODO R5: add a 60-step clock independent of rendering and replay without mutating earlier frames.
// TODO R6: replace the manual positioning jig with training, match and two mirrored trials.
