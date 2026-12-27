// Deterministic court space. Physics is advanced at 120 Hz, independently of display size.
(() => {
  'use strict'
  const W = 420, H = 760, RIM = 629, FLOOR = RIM - 29, L = 28, R = W - L
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
  const stages = [
    ['day', '大理 · 洱海', '风花雪月，颠锅岁月'],
    ['dusk', '元阳 · 梯田', '梯田开席，辣度加倍'],
    ['night', '丽江 · 玉龙雪山', '海拔上去了，菌子也飘了']
  ]
  const costumes = [
    ['hero', '街溜菌', 0], ['aqua', '见手蓝', 6], ['cosmo', '银河蹦迪菌', 15], ['king', '滇峰菌王', 30]
  ]
  const titleFor = hits => [
    ['锅底体验官','锅都没热，菌子先下班了。'],
    ['洱海漏勺','大理的风，专吹你的锅。'],
    ['大理颠勺王','别人在洱海喂海鸥，你在喂菌子。'],
    ['梯田显眼包','一锅下去，隔壁村都看见小人了。'],
    ['雪山飞行员','别喊了，你的菌子在丽江转机。'],
    ['云南颠锅仙人','建议云南给你单开一条航线。'],
    ['宇宙第一颠','你先别颠了，空间站打电话来了。']
  ][hits === 0 ? 0 : hits < 4 ? 1 : hits < 7 ? 2 : hits < 15 ? 3 : hits < 24 ? 4 : hits < 45 ? 5 : 6]

  class Match {
    constructor(emit = () => {}, rand = Math.random) {
      this.emit = emit
      this.rand = rand
      this.time = this.hits = this.score = this.combo = this.longest = this.perfects = 0
      this.stage = this.lap = this.heat = this.fever = this.fevers = this.peppers = 0
      this.cutin = 0
      this.lives = 3
      this.saved = false
      this.saves = this.blues = this.gulls = 0
      this.wok = {x:210, target:210, v:0}
      this.objects = []
      this.done = false
      this.spawn()
    }
    get radius() {
      return (this.fever ? 99 : 71 - Math.min(18, this.hits*.76)) - Math.min(13,Math.max(0, this.hits-30)*0.6)
    }
    get sweet() { return (this.fever ? 38 : 26 - Math.min(this.hits * .31, 8))-Math.min(5,Math.max(0,this.hits-30)*.25) }
    spawn() {
      const first = this.time === 0
      const x = first ? 125 : 96 + this.rand()*228
      this.ball = {x, y:166, vx:(x < 210 ? 1 : -1)*(first ? 146 : 174), vy:0, g:first ? 820 : 1040, spin:0}
      this.hold = first ? .58 : .48
      this.fall = false
      this.objects.length = 0
    }
    aim(x) { this.wok.target = clamp(x, 29, W-29) }
    step(dt) {
      if (this.done) return
      if (this.cutin>0) { this.cutin = Math.max(0,this.cutin-dt);return }
      this.time += dt
      const p = this.wok, b = this.ball
      const mv = clamp((p.target-p.x)*(1-Math.exp(-40*dt)), -1920*dt, 1920*dt)
      p.x += mv
      p.v += (mv/dt-p.v)*(1-Math.exp(-22*dt))
      if (this.hold > 0) { this.hold -= dt; return }
      const lastY = b.y
      b.vy += b.g * dt
      b.y += b.vy * dt
      b.x += b.vx * dt
      b.spin += (b.vx/205) * dt
      if ((b.x<L && b.vx<0) || (b.x>R && b.vx>0)) {
        b.x = b.x<L ? 2*L-b.x : 2*R-b.x
        b.vx *= -1
        this.emit('wall', {x:b.x, y:b.y})
      }
      if (this.fall) {
        if (b.y > H+40) {
          if (this.lives <= 0) { this.done = true; this.emit('end') }
          else this.spawn()
        }
        return
      }
      this.visit(dt)
      if (lastY < FLOOR && b.y >= FLOOR && b.vy>0) {
        let dx = b.x - p.x
        let rescue = false
        if (Math.abs(dx)>this.radius+6) {
          if (!this.saved) {
            this.lives--
            this.combo = this.heat = this.fever = 0
            this.fall = true
            this.emit('miss', {x:b.x,y:b.y})
            return
          }
          this.saved = false
          this.saves++
          rescue = true
          dx = 0
        }
        this.bounce(dx, rescue)
      }
    }
    bounce(dx, rescue) {
      const b = this.ball
      const perfect = !rescue && Math.abs(dx)<=this.sweet
      const hot = this.fever>0
      this.hits++
      if (perfect) {
        this.perfects++
        this.combo++
        this.longest = Math.max(this.longest, this.combo)
        if (!hot) this.heat++
      } else this.combo = 0
      const points = (perfect ? 15 + 5*Math.min(5,this.combo) : rescue ? 5 : 10)*(hot ? 2 : 1)
      this.score += points
      if (hot) this.fever--
      this.emit(rescue ? 'save' : perfect ? 'perfect' : 'bounce', {points, x:b.x, y:RIM, combo:this.combo})
      this.ignite()
      const trip = this.hits % 24
      const stage = trip < 7 ? 0 : trip < 15 ? 1 : 2
      this.lap = Math.floor(this.hits/24)
      if (this.stage !== stage) {
        this.stage = stage
        this.emit('stage', {stage, lap:this.lap})
      }
      // Each arc has a chosen apex and flight time. Edge hits and fast swipes bank the next shot.
      const duration = Math.max(.68, 1.58 - .025*this.hits - .055*this.lap) + this.rand()*.09
      const rise = 337 + this.rand()*75 + (perfect ? 34 : 0)
      b.y = FLOOR - .01
      b.g = 8*rise/(duration*duration)
      b.vy = -4*rise/duration
      let v = b.vx*.54 + dx*3.2 + (rescue ? 0 : clamp(this.wok.v*.14,-72,72))
      const speed = 144 + Math.min(370, this.hits*8) + this.rand()*55
      const dir = Math.abs(v)<44 ? (b.x<210 ? 1 : -1) : Math.sign(v)
      b.vx = this.hits===1 ? -speed : dir*clamp(Math.abs(v) + this.rand()*70, speed, speed+104)
      b.spin = 0
      this.place(duration)
    }
    ignite() {
      if (this.heat >= 3 && !this.fever) {
        this.heat = 0
        this.fever = 3
        this.fevers++
        this.cutin = this.fevers<=3 ? .72 : .35
        this.emit('fever')
      }
    }
    place(duration) {
      this.objects.length = 0
      const b = this.ball
      const t = this.hits % 8
      const kinds = [[], ['chili'], ['blue'], ['chili'], ['gull'], ['chili'], ['blue'], ['gull']][t].slice()
      if (this.hits>=7 && this.hits%2===0) kinds.push('chili')
      if (this.hits>=15 && this.hits%4===1) kinds.push('gull')
      kinds.forEach((kind,i) => {
        const u = i===0 ? .35 : .68
        const time = duration*u
        let x = b.x + b.vx*time
        while (x > R || x < L) x = x > R ? R*2-x : L*2-x
        const y = b.y + b.vy*time + .5*b.g*time*time
        const gull = kind==='gull'
        const vx = gull ? (x < 210 ? 1 : -1) * (210 + this.rand()*92) : 0
        const wobble = (this.rand()-.5)*(this.hits<=4 ? 29 : gull ? 95 : 141)
        x = clamp(x + wobble,35,385)
        this.objects.push({kind, x:x-vx*time, y, base:y, vx, age:0, phase:this.rand()*6})
      })
    }
    visit(dt) {
      const b = this.ball
      for (const o of this.objects) {
        if (o.dead) continue
        o.age += dt
        o.x += o.vx*dt
        o.y = o.base+Math.sin(o.phase+o.age*6)*12
        if (Math.hypot(b.x-o.x, b.y-o.y)>(o.kind==='gull'?47:44)) continue
        o.dead = true
        let points = 0
        if (o.kind === 'blue') {
          points = this.saved ? 40 : 15
          this.saved = true
          this.blues++
        } else if (o.kind==='chili') {
          points = 20
          this.peppers++
          if (!this.fever) this.heat++
        } else {
          this.gulls++
          if (this.fever) points = 50
          else { b.vx = -Math.sign(b.vx)*Math.min(530, Math.abs(b.vx)*1.13); b.spin += 1.35 }
        }
        this.score += points
        this.emit(o.kind,{x:o.x, y:o.y, points})
        this.ignite()
      }
    }
  }
  const api = {Match, W, H, RIM, FLOOR, L, R, clamp, stages, costumes, titleFor}
  if (typeof module !== 'undefined') module.exports = api
  else window.Arcade = api
})()
