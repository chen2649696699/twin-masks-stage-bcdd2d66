// Short original impact / cloth transients. No music, samples or network.
export class Foley {
  constructor(){ this.enabled=true }
  unlock() {
    if(!this.enabled || !globalThis.AudioContext || navigator.userActivation?.hasBeenActive===false) return
    try {
      this.c??=new AudioContext()
      if(this.c.state==='suspended') this.c.resume().catch(()=>{})
    } catch { this.enabled=false }
  }
  play(name) {
    const c=this.c
    if (!this.enabled || !c || c.state!=='running') return
    const params={hit:[.16,430,.21],trade:[.21,620,.26],riposte:[.22,2560,.18],
      Q:[.09,1400,.08],H:[.14,810,.12],P:[.1,2860,.06],tick:[.046,1130,.09],
      step:[.06,360,.11]}
    const [time,freq,volume]=params[name]??params.tick
    const buf=c.createBuffer(1,Math.round(c.sampleRate*time),c.sampleRate)
    const wave=buf.getChannelData(0)
    for(let k=0;k<wave.length;k++) wave[k]=(Math.random()*2-1)*Math.exp(-4*k/wave.length)
    const n=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain()
    n.buffer=buf
    filter.type=name==='riposte'?'bandpass':'lowpass'
    filter.frequency.value=freq; filter.Q.value=name==='riposte'?9:1
    gain.gain.value=volume
    n.connect(filter).connect(gain).connect(c.destination)
    n.start()
  }
}
