// This file intentionally imports neither the referee nor Phaser.
// Derive the first event directly from a set of allowed centre distances.
export function oracle({ distance, side, left, right, offset, hpA, hpB }) {
  const when = [6, 6+offset], life = [hpA,hpB], keys = [left,right]
  const due = keys.map((key,i) => {
    if (key==='Q' && [1,2].includes(distance)) return when[i]+3
    if (key==='H' && [2,3,4].includes(distance)) return when[i]+5
    return Infinity
  })
  const t=Math.min(...due)
  if (!Number.isFinite(t)) return [-1,hpA,hpB,'dry',-1]
  let mark=due[0]===due[1]?'trade':'hit'
  for (const i of [0,1]) {
    if (due[i]!==t) continue
    const j=1-i
    if (keys[j]==='P' && [when[j],when[j]+1,when[j]+2].includes(t)) {
      life[i]-=2
      mark='riposte'
    } else life[j]-=keys[i]==='Q'?2:3
  }
  return [t,Math.max(0,life[0]),Math.max(0,life[1]),mark,t+5]
}
export function* corpus() {
  for (const side of [1,-1])
    for (let distance=1;distance<=6;distance++)
      for (const left of 'QHP')
        for (const right of 'QHP')
          for (let offset=-6;offset<=6;offset++)
            for (const hpA of [2,4])
              for (const hpB of [2,4])
                yield {distance,side,left,right,offset,hpA,hpB}
}
export function swap(c) {
  return {...c, side:-c.side, left:c.right,right:c.left,hpA:c.hpB,hpB:c.hpA,offset:-c.offset}
}
