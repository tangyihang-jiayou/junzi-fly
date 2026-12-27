const test=require('node:test')
const assert=require('node:assert/strict')
const {Match, W, L, R, FLOOR}=require('../src/engine.js')
const tick=1/120
function run(g,frames,mode='idle'){
  for(let i=0;i<frames&&!g.done;i++){
    if(mode==='follow')g.aim(g.ball.x)
    g.step(tick)
    assert.ok(g.ball.x>=L&&g.ball.x<=R)
    assert.ok(g.wok.x>=0&&g.wok.x<=W)
    assert.ok(g.lives>=0&&g.lives<=3)
  }
}
test('a missed catch costs one life, the third ends the game once',()=>{
  const log=[]
  const g=new Match(type=>log.push(type),()=>.53)
  for(let j=0;j<3;j++){
    g.aim(29);g.hold=0;g.ball.x=380;g.ball.y=FLOOR-1;g.ball.vx=0;g.ball.vy=600
    run(g,48)
    assert.equal(g.lives,2-j)
  }
  run(g,600);g.step(tick)
  assert.equal(log.filter(s=>s==='end').length,1)
  assert.equal(log.filter(s=>s==='miss').length,3)
  assert.equal(g.done,true)
})
test('blue companion consumes one rescue before lives are lost',()=>{
  const g=new Match()
  Object.assign(g,{hold:0,saved:true})
  Object.assign(g.ball,{x:380,y:FLOOR-1,vy:600})
  g.step(tick)
  assert.equal(g.saved,false)
  assert.equal(g.saves,1)
  assert.equal(g.lives,3)
  assert.equal(g.hits,1)
})
test('three perfect hits ignite exactly three double-score bounces',()=>{
  const g=new Match()
  for(let i=0;i<3;i++)g.bounce(0,false)
  assert.equal(g.fever,3)
  assert.ok(g.cutin>0)
  const t=g.time
  run(g,48)
  assert.equal(g.time,t)
  const score=g.score
  for(let i=0;i<3;i++)g.bounce(46,false)
  assert.equal(g.score-score,60)
  assert.equal(g.fever,0)
  assert.equal(g.combo,0)
})
test('gull reverses flight unless fever is active',()=>{
  for(const hot of [0,1]){
    const g=new Match()
    g.fever=hot
    g.objects.push({kind:'gull',x:g.ball.x,base:g.ball.y,age:0,phase:0,vx:-1})
    g.visit(tick)
    assert.equal(g.gulls,1)
    assert.equal(g.ball.vx>0,Boolean(hot))
    assert.equal(g.score,hot?50:0)
  }
})
test('a consistent player visits all scenes, survives a lap and unlocks all costumes',()=>{
  let seed=426,events=[]
  const g=new Match((type,d)=>{if(type==='stage')events.push(d.stage)},()=>((seed=seed*16807%2147483647)/2147483647))
  run(g,120*70,'follow')
  assert.ok(g.hits>=30)
  assert.ok(g.fevers>=3)
  assert.deepEqual(events.slice(0,3),[1,2,0])
  assert.ok(g.blues>0&&g.gulls>0&&g.peppers>0)
})
