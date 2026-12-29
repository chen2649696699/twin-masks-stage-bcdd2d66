import { W,H } from './brush.mjs'
import { paintStage, atmosphere } from './stage.mjs'

// Phaser owns scene lifetime, scale, canvas textures and the render loop.
// Input is handled on the HTML surface so keyboard, touch and assistive controls share one route.
export function mount(parent,boot) {
  if (globalThis.Phaser?.VERSION!=='3.90.0') throw Error('本地 Phaser 3.90.0 未加载')
  const P=globalThis.Phaser
  class Theatre extends P.Scene {
    constructor(){ super({key:'theatre'}) }
    create() {
      const stage=this.textures.createCanvas('theatre-still',W,H)
      paintStage(stage.context)
      stage.refresh()
      this.add.image(0,0,'theatre-still').setOrigin(0)
      this.silk=this.textures.createCanvas('actors',W,H)
      this.add.image(0,0,'actors').setOrigin(0)
      this.act=boot(P,this)
      this.game.canvas.setAttribute('aria-hidden','true')
      this.draw(performance.now())
      document.getElementById('boot').hidden=true
      document.getElementById(parent).dataset.ready='yes'
    }
    draw(ms) {
      const c=this.silk.context
      c.clearRect(0,0,W,H)
      c.lineJoin='round';c.lineCap='round'
      atmosphere(c,ms,this.act.reduced())
      this.act.paint(c,ms)
      this.silk.refresh()
    }
    update() {
      if (!this.act) return
      const time=performance.now()
      this.act.advance(time)
      this.draw(time)
    }
  }
  return new P.Game({
    type:P.CANVAS,parent,width:W,height:H,backgroundColor:'#101622',
    scale:{mode:P.Scale.NONE,width:W,height:H},
    banner:false,audio:{noAudio:true}, input:{mouse:false,touch:false,keyboard:false},
    scene:[Theatre], render:{antialias:true,roundPixels:false},
    fps:{smoothStep:false},disableContextMenu:true
  })
}
