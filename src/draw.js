(() => {
  'use strict'
  const {W,H,RIM,clamp,stages,costumes} = Arcade
  const view = document.querySelector('#view'), land = document.querySelector('#land')
  const ink='#27120c', milk='#fff8df', gold='#ffdc19', red='#ff3a18', cyan='#43f6ff'
  const {sin,cos,abs,min,max,PI,random} = Math, TAU = 2*PI
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let c = view.getContext('2d'), dpr, width, height, sx, sy, top, left, wide, stageId = 0
  const art = {}
  function load(id) {
    if (art[id]) return art[id].ready
    const a = art[id] = new Image()
    a.ready = new Promise((resolve,reject) => {
      a.onload = resolve
      a.onerror = () => {
        if (!a.retried) { a.retried=true;setTimeout(()=>a.src=a.src,350);return }
        delete art[id];reject(Error(id))
      }
    })
    a.src=window.ART?.[id]||'assets/art/'+id+'.webp'
    return a.ready
  }
  function scene(id) {
    stageId = id
    const key = stages[id][0]+(wide?'-wide':'')
    if (land.lastChild?.dataset.key === key) return
    load(key).then(()=>{
      if (key!==stages[stageId][0]+(wide?'-wide':'')) return
      const a = art[key]
      if (a===land.lastChild) return
      const old = land.lastChild
      a.dataset.key = key
      if (old) a.style.opacity=0
      land.append(a)
      requestAnimationFrame(()=>requestAnimationFrame(()=>a.style.opacity=1))
      if(old) setTimeout(()=>{if(old!==land.lastChild) old.remove()},620)
    }).catch(()=>{})
  }
  function resize() {
    width=view.clientWidth; height=view.clientHeight
    wide = width/height>1.02
    dpr=min(2.5,devicePixelRatio||1,2700/max(width,height))
    view.width=Math.round(width*dpr); view.height=Math.round(height*dpr)
    const root=document.documentElement
    top=parseInt(getComputedStyle(document.querySelector('header')).top)||0
    top=max(0,top-height*.04)
    sy=(height-top-parseFloat(getComputedStyle(land).paddingBottom||0))/H
    sx=min(width/W,sy*1.15)
    left=(width-W*sx)*.5
    root.style.setProperty('--height',sy*H+'px')
    root.style.setProperty('--top',top+'px')
    root.style.setProperty('--u',min(sy*7.6,width/43)+'px')
    c.setTransform(dpr,0,0,dpr,0,0)
    c.imageSmoothingQuality='high'
    scene(stageId)
  }
  function sprite(id,x,y,w,a=0,scaleY=1,flip=false,ox=.5,oy=.5) {
    const img=art[id]
    if (!img?.naturalWidth || w<=0) return
    const h=w*img.naturalHeight/img.naturalWidth
    c.save()
    c.translate(x,y); c.rotate(a); c.scale(flip?-1:1,scaleY)
    c.drawImage(img,-ox*w,-oy*h,w,h)
    c.restore()
  }
  function stroke(fill,edge=ink,line=2) {
    if (fill) {c.fillStyle=fill;c.fill()}
    if (line) {c.lineWidth=line;c.strokeStyle=edge;c.stroke()}
  }
  function box(x,y,w,h,r,fill,edge=ink,line=2) {
    c.beginPath();c.roundRect(x,y,w,h,r);stroke(fill,edge,line)
  }
  function poly(points,fill,edge=ink,line=2) {
    c.beginPath()
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.closePath();stroke(fill,edge,line)
  }
  function text(s,x,y,size,color=milk,out=ink,lw=size*.19,d=0,angle=0) {
    c.save();c.translate(x,y);c.rotate(angle)
    c.textAlign='center';c.textBaseline='middle'
    c.font='900 '+size+'px Lil,Jun,"PingFang SC","Microsoft Yahei",sans-serif'
    c.lineWidth=lw;c.strokeStyle=out;c.fillStyle=color
    if(d)c.strokeText(s,0,d)
    if(lw)c.strokeText(s,0,0)
    c.fillText(s,0,0);c.restore()
  }
  function star(x,y,r,rot=0,color=gold,line=1.8,n=4) {
    c.save();c.translate(x,y);c.rotate(rot)
    c.beginPath()
    for(let j=0;j<n*2;j++){
      const a=j*PI/n,l=j%2?(n===4?.27:.54):1
      c.lineTo(sin(a)*l*r,-cos(a)*l*r)
    }
    c.closePath();stroke(color,ink,line)
    c.restore()
  }
  function rays(x,y,r,t,n=19,alpha=.14) {
    c.save();c.translate(x,y);c.rotate(t)
    const grad=c.createRadialGradient(0,0,0,0,0,r)
    grad.addColorStop(0,'#fff9a7');grad.addColorStop(.57,'#fffde198');grad.addColorStop(1,'#fffcd500')
    c.globalAlpha=alpha
    c.beginPath()
    for(let j=0;j<n;j++){
      const a=j*TAU/n
      c.moveTo(0,0);c.lineTo(cos(a)*r,sin(a)*r);c.lineTo(cos(a+.42*TAU/n)*r,sin(a+.42*TAU/n)*r)
    }
    c.fillStyle=grad;c.fill();c.restore()
  }
  function breeze(t,span,h,night=false) {
    c.save()
    for (let i=1;i<=min(40,span/25);i++) {
      const s=2.5+(i%4)*.85
      const x=((i*277+t*(29+i%7*6))%(span+40))-20
      const y=(i*693.5+t*(26+i%4*5))%(h+50)-25+sin(i+t*2)*14
      if(night){star(x,y,s,0,milk,0);continue}
      c.save();c.translate(x,y);c.rotate(t*2+i)
      c.scale(.48+.45*sin(i+t*3),1)
      c.beginPath();c.ellipse(0,0,s,s*1.7,.5,0,TAU)
      stroke(i%4?'#ff77a4':'#ffcb17','#a92929',.6);c.restore()
    }
    c.restore()
  }
  function ribbon(x,y,size) {
    c.save();c.translate(x,y);c.scale(size,size);c.rotate(-.047)
    for(const k of [-1,1]){
      c.save();c.scale(k,1)
      poly([75,0,127,-4,118,9,128,20,81,20], '#f33117',ink,2.5)
      poly([77,4,94,11,81,20],'#961510')
      c.restore()
    }
    box(-97,-16,194,32,6,'#ff4120',ink,3)
    for (const i of [-82,82])star(i,-.5,8,0,gold,.4,5)
    text('云 南 颠 锅 大 赛',0,-1,16,milk,'#a91307',1.3,1)
    c.restore()
  }
  function streak(x,y,a,size) {
    c.save();c.translate(x,y);c.rotate(a)
    for(const i of [-1,0,1]){
      const p=i*12
      poly([0,p, -size*(i===0?1:.62),p+i*13,-1,p+4],milk,ink,1.65)
    }
    c.restore()
  }
  function home(t,skin,kick) {
    if(reduced)t=0
    c.save();c.translate(width/2,top);c.scale(sy,sy)
    const span=width/sy, narrow=span<580
    const lw=min(span*.946,636), hw=min(span*.55,237)
    const bounce=sin(t*3.6), x=cos(t*2.5)*4, y=(narrow?365:364)+bounce*10-kick*35
    const fx=min(span*.337,315), fy=narrow?10:0, gy=narrow?-30:0
    rays(0,385,min(690,span*1.02),t*.055,21,.38)
    c.save();c.translate(-span/2,0);breeze(t,span,760);c.restore()
    for (const [dx,dy,s] of [[-.92,80,16],[-1.1,-110,9],[.95,-88,17],[1,106,8],[-.59,-19,14],[.54,97,14],[.69,-92,10],[-.62,139,8]]){
      star(dx*fx,355+dy+sin(t*3+s)*6,s*(.94+.18*sin(t*5+dy)),sin(t+s)*.3,s>10?gold:milk,1.8)
    }
    // Steam and little wisps orbit the pan behind the cast.
    for(let j=0;j<10;j++){
      const u=(t*.7+j*.41)%1, xx=sin(j*7.2)*103
      c.save();c.globalAlpha=(1-u)*.77
      c.beginPath();c.arc(xx+sin(t*4+j)*10,510-u*103,5+u*15,0,TAU);stroke(milk,null,0)
      c.restore()
    }
    const bw=min(span*.194,112), gw=min(span*.238,142)
    streak(-fx+9,356+fy,.68,bw*.48)
    streak(fx+10,337+gy,2.85,bw*.48)
    sprite('blue',-fx+sin(t*2.9)*9,365+fy+cos(t*3.8)*14,bw,-.28+sin(t*4.3)*.17)
    sprite('gull',fx+sin(t*2.3)*8,340+gy+sin(t*4)*13,gw,.22+.14*sin(t*5))
    sprite('chili',-fx*.78,469+sin(t*4)*8,bw*.48,.88+sin(t*3)*.24)
    sprite('chili',fx*.76,446+cos(t*3.9)*10,bw*.43,-.3+cos(t*2.8)*.55,1,true)
    const pot=min(span*.655,335)
    const tilt=-.052+.033*cos(t*3.6)
    sprite('wok',0,510+cos(t*3.6)*4,pot,tilt,1,false,.447,.31)
    sprite(skin,x,y,hw*(1+kick*.08),-.04+.085*cos(t*3.6)+TAU*kick,1-bounce*.016)
    if(skin==='hero'&&!kick)star(x+hw*.068,y-hw*.05,9+sin(t*5)*7,.22,'white',0)
    const ly=narrow?min(167,227-lw*.16):130
    sprite('logo',0,ly+sin(t*2)*2,lw,-.036+.01*sin(t*2),1)
    ribbon(0,narrow?ly+lw*.163:222,narrow?min(span/500,.94):.98)
    c.restore()
  }

  const sparks=[], floats=[], trail=[]
  let shake=0, impact=0, pulse=0, flash=0, ring=0, impactX=0, message='', sub='', msgTime=0, maxMsg=0
  function burst(x,y,n,tint,force=1) {
    for(let j=0;j<n;j++) {
      const a=random()*TAU,s=(random()*245+70)*force
      sparks.push({x,y,vx:cos(a)*s,vy:sin(a)*s-80,r:random()*6+2,
        color:[tint,gold,milk,tint,'#fe6926'][j%5],type:j%3,age:0,ttl:.34+random()*.4})
    }
  }
  function caption(s,subtext,duration=1.16) {
    message=s;sub=subtext;msgTime=maxMsg=duration
  }
  function label(s,x,y,color=milk,size=21) {
    floats.push({s,x:clamp(x,76,344),y,color,size,age:0})
  }
  function reset() {
    sparks.length=floats.length=trail.length=0
    shake=impact=pulse=flash=ring=msgTime=0
    scene(0)
  }
  function effect(type,d,g) {
    const {x,y,points,combo}=d
    switch(type) {
      case 'save':case 'bounce':case 'perfect': {
        const perfect=type==='perfect'
        shake=perfect?5:2;impact=1;impactX=x;ring=1;pulse=1
        burst(x,y-10,perfect?26:14,perfect?gold:'#ff491a')
        const shout=['正中锅心','颠得板扎','锅气十足','好嗨哟','菌子起飞','颠疯了']
        const s=type==='save'?'小人救场':perfect?shout[min(combo-1,5)]:'好颠'
        label(s+' +'+points,x,y-77,perfect?gold:type==='save'?cyan:milk,perfect?23:19)
        if(type==='save')caption('这锅我接了！','小蓝人替你救回一颠',.88)
        break
      }
      case 'wall':burst(x,y,6,milk,.65);break
      case 'miss':
        shake=9;flash=.38;burst(x,y,16,red)
        caption(g.lives?['菌飞蛋打！','菌子溜了！','锅呢？锅呢！'][g.lives]:'彻底翻锅！',g.lives?(g.lives===1?'最后一颗心啦！':'稳住，还有两颗心！'):'',1.08)
        break
      case 'gull':
        shake=6;burst(x,y,18,milk)
        label(points?'海鸥退退退 +50':'海鸥截胡！',x,y-37,points?gold:milk,20)
        break
      case 'chili':case 'blue':
        burst(x,y,15,type==='blue'?cyan:red)
        label(type==='blue'?(points===40?'小人蹦迪 +40':'小人护体 +15'):'加辣 +20',x,y-34,type==='blue'?cyan:gold,18)
        break
      case 'fever':
        shake=8;flash=1;burst(210,435,48,gold,1.5)
        caption('炸锅啦！','大锅上场   ·   颠锅双倍分',1.05)
        break
      case 'stage':
        scene(g.stage)
        caption(g.stage===0?'第 '+(g.lap+1)+' 圈！':stages[g.stage][1],stages[g.stage][2],1.2)
        break
    }
  }
  function advance(dt,g) {
    shake*=Math.exp(-14*dt)
    impact=max(0,impact-dt*4.7);pulse=max(0,pulse-dt*4.4)
    flash=max(0,flash-dt*3.8);ring=max(0,ring-dt*3);msgTime=max(0,msgTime-dt)
    for(let i=sparks.length-1;i>=0;i--){
      const s=sparks[i];s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=680*dt;s.age+=dt
      if(s.age>=s.ttl)sparks.splice(i,1)
    }
    for(let i=floats.length-1;i>=0;i--){
      const l=floats[i];l.age+=dt
      if(l.age>=.84)floats.splice(i,1)
    }
    const b=g.ball
    if(g.hold>0)trail.length=0
    else if(dt>0 && (!trail.length||g.time-trail.at(-1).time>=.012)){
      trail.push({x:b.x,y:b.y,time:g.time})
      if(trail.length>11)trail.shift()
    }
  }
  function heart(x,y,on){
    c.save();c.translate(x,y)
    c.beginPath();c.moveTo(0,11);c.bezierCurveTo(-26,-7,-7,-16,0,-7);c.bezierCurveTo(7,-16,26,-7,0,11)
    stroke(on?'#ff3a32':'#0003',ink,2.5)
    if(on){c.beginPath();c.arc(-5,-4,2.3,0,TAU);stroke('#fff2bf',null,0)}
    c.restore()
  }
  function cutin(g,skin) {
    const variant=(g.fevers-1)%3
    const u=1-g.cutin/(g.fevers<=3?.72:.35)
    const k=reduced?1:min(1,u*6,(1-u)*7)
    const colors=['#04acf7','#ed4323','#8b41eb']
    const chars=['blue',skin,'gull']
    const words=['见小人啦！','菌子颠锅！','海鸥起飞！']
    c.save()
    c.fillStyle='rgba(39,10,19,'+k*.37+')';c.fillRect(-left/sx,0,width/sx,H)
    c.translate(210,360);c.rotate(-.104);c.scale(1,k+.001)
    const size=width/(2*sx)+80
    box(-size,-102,size*2,204,0,colors[variant],ink,9)
    c.beginPath();c.rect(-size,-100,2*size,200);c.clip()
    c.fillStyle='#fff7d444'
    for(let j=-12;j<13;j++){
      const xx=sin(j*12+u*8)*55+160
      for(const sign of [-1,1])poly([sign*size,j*9,sign*size,j*9+8,sign*xx,j*8],milk,null,0)
    }
    rays(-92,2,405,u*.8,16,.67)
    sprite(chars[variant],-115-(1-k)*160,20,202+u*20,-.15+u*.21,1,variant===2)
    if(variant===1)sprite('wok',-101,-66,119,.48)
    c.translate((1-k)*180,0)
    text(words[variant],85,-16,39,gold,ink,7,4,-.04)
    box(-4,26,178,34,17,ink,null,0)
    text(variant===1?'用菌盖接锅   ×2':'炸锅模式   ·   双倍分',85,42,16,milk,ink,0)
    star(28,-73,15,u*4,gold,2)
    star(178,71,9,u*5,milk,1.8)
    c.restore()
  }
  function hud(g) {
    const t=g.time, hot=g.fever
    for(let i=0;i<3;i++)heart(29+i*29,35,g.lives>i)
    text(g.score,210,43,49+sin(pulse*PI)*6,hot?gold:milk,ink,6,3)
    text(g.hits+' 颠',210,82,17,gold,ink,4,1)
    text(stages[g.stage][1],65,70,15,milk,ink,3.9,1)
    if(left>=sx*95) sprite('logo',350,45,124,-.06)
    if(g.saved){
      sprite('blue',31,110,29,sin(t*7)*.19)
      text('护体',67,112,14,cyan,ink,3)
    }
    // A low progress indicator keeps the center of the court readable during a fall.
    const my=hot&&g.fevers%3===2 ? 737 : 723
    box(130,my-14,160,29,16,'#2f190cdd',ink,2.5)
    sprite('chili',144,my-1,31,sin(t*4)*.11)
    for(let i=0;i<3;i++)box(166+28*i,my-6,24,13,6,(hot||g.heat)>i?hot?'#ffec26':'#ff571e':'#fff7db59',null,0)
    text(hot?'×2':'火力',268,my,14,hot?gold:milk,ink,1.5)
    if(g.combo>=2)text(g.combo+' 连准',347,my,19,gold,ink,4,1,-.095)
  }
  function play(g,skin,dt) {
    if(!g.cutin)advance(dt,g)
    const t=g.time, hot=g.fever, b=g.ball, p=g.wok
    const swap=hot&&g.fevers%3===2, bird=hot&&g.fevers%3===0
    c.save()
    c.translate(left,top);c.scale(sx,sy)
    const gutter=left/sx
    if(gutter>1){
      c.fillStyle='rgba(20,15,41,.20)'
      c.fillRect(-gutter,0,gutter,H);c.fillRect(W,0,gutter,H)
      c.save();c.setLineDash([7,11]);c.strokeStyle='#fffcdfcc';c.lineWidth=2.6
      c.beginPath();c.moveTo(0,0);c.lineTo(0,H);c.moveTo(W,0);c.lineTo(W,H);c.stroke();c.restore()
    }
    if(hot) {
      rays(210,330,540,t*.74,20,.56)
      const v=c.createLinearGradient(0,0,420,0)
      v.addColorStop(0,'#ff481c96');v.addColorStop(.17,'#ffcd0000')
      v.addColorStop(.83,'#ffcd0000');v.addColorStop(1,'#ff481c96')
      c.fillStyle=v;c.fillRect(0,0,W,H)
      for(let i=0;i<6;i++)sprite('blue',i<3?12:408,225+(i%3)*116+sin(t*9+i)*19,39,cos(t*9+i)*.39,1,i>2)
    }
    if(g.stage===2)breeze(t,420,560,true)
    if(!reduced)c.translate(sin(t*112)*shake,sin(t*157)*shake*.64)
    const hotColor=hot?gold:milk
    for(const o of g.objects) {
      if(o.dead)continue
      const size=o.kind==='gull'?80:o.kind==='blue'?54:46
      if(o.kind!=='gull') {
        rays(o.x,o.y,53,t*1.5,9,.68)
        star(o.x+24,o.y-14,7+sin(t*8)*3,t,hotColor,1)
      }
      sprite(o.kind,o.x,o.y,size*min(1,o.age*7),sin(t*9)*.2,1,o.vx>0)
    }
    for(let j=0;j<trail.length;j++) {
      const a=trail[j],r=(j+1)/trail.length
      c.beginPath();c.arc(a.x,a.y,(hot?28:17)*r,0,TAU)
      c.globalAlpha=r*.62;stroke(hot?['#ff3151','#ffab00','#fff335','#5bfff8'][j%4]:'#fffce5',null,0)
    }
    c.globalAlpha=1
    if(!g.fall){
      const h=clamp((b.y-265)/320,0,1)
      c.save();c.globalAlpha=.25+h*.75;c.setLineDash([2,9]);c.strokeStyle='#ffffed';c.lineWidth=2.8
      c.beginPath();c.moveTo(b.x,b.y+26);c.lineTo(b.x,RIM-12);c.stroke()
      poly([b.x-8,606,b.x+8,606,b.x,616],hotColor,ink,1.7);c.restore()
    }
    const w=g.radius*2/.786
    const tilt=clamp(p.v/5000,-.094,.094)
    const py=RIM+sin(impact*TAU)*7
    c.save();c.translate(p.x,py);c.rotate(tilt)
    if(hot) {
      for(let i=0;i<7;i++)star(sin(t*4+i)*w*.39,10+cos(t*7+i)*21,9+sin(t*6+i)*4,t,hotColor,1)
    }
    if(swap){
      sprite(skin,0,32,2.24*g.radius,0,.64)
      box(-g.radius,-4,2*g.radius,8,4,'#ffd336a0',ink,1.5)
    }else sprite('wok',0,0,w,0,1,false,.449,.304)
    c.beginPath();c.ellipse(0,0,g.sweet,4,0,0,TAU);stroke('#ffdf24',milk,1)
    c.restore()
    if(g.saved)sprite('blue',p.x+(p.x>210?-1:1)*(g.radius-8),py-24+sin(t*9)*3,37,sin(t*8)*.15)
    if(hot)rays(b.x,b.y,100,t*3,12,.84)
    const spin=clamp(b.spin*.54,-.53,.53)+.17*sin(t*6)+(g.fall?b.y*.012:0)
    const bw=(hot?84:72)*(1+impact*.19)
    if(swap)sprite('wok',b.x,b.y,124,spin+sin(t*7)*.46,1.22,false,.45)
    else if(bird)sprite('gull',b.x,b.y,96,spin,1-.24*impact,b.vx>0)
    else sprite(g.fall?'cry':skin,b.x,b.y,bw,spin,1-.24*impact)
    if(ring){
      c.save();c.globalAlpha=ring;c.beginPath();c.ellipse(impactX,RIM,90*(1-ring),21*(1-ring),0,0,TAU);stroke(null,hotColor,3);c.restore()
    }
    for(const s of sparks){
      const k=1-s.age/s.ttl
      if(s.type===0)star(s.x,s.y,s.r*k*1.7,s.age*8,s.color,.95)
      else {
        c.save();c.translate(s.x,s.y);c.rotate(s.age*12)
        box(-s.r*k,-s.r*.31*k,s.r*2*k,s.r*.62*k,2,s.color,null,0);c.restore()
      }
    }
    for(const f of floats){
      const k=f.age
      c.globalAlpha=clamp((.84-k)*5,0,1)
      text(f.s,f.x,f.y-74*k,f.size*min(1,k*14+.32),f.color,ink,4,2,-.10)
    }
    c.globalAlpha=1
    if (msgTime>0) {
      const k=min(1,(maxMsg-msgTime)*9+.35,msgTime*5)
      c.save();c.translate(210,445);c.scale(k,k)
      text(message,0,0,33,gold,ink,6,3,-.067)
      if(sub)text(sub,0,39,16,milk,ink,3.8,1)
      c.restore()
    } else if (!g.hits&&g.time<1.65) {
      const off=sin(t*6)*18
      box(91,439,238,49,27,'#27120cdb',milk,2)
      text('左右移动，接住菌子',210,463,20,milk,ink,1)
      for (const k of [-1,1]){
        const x=210+k*(69+abs(off))
        poly([x-10*k,542,x+10*k,542,x+10*k,535,x+27*k,548,x+10*k,560,x+10*k,553,x-10*k,553],gold,ink,2.5)
      }
    }
    if(flash&&!reduced){c.fillStyle='rgba(255,239,147,'+flash*.31+')';c.fillRect(-gutter,0,W+gutter*2,H)}
    c.restore()
    c.save();c.translate(left,top);c.scale(sx,sy);hud(g)
    if(g.cutin)cutin(g,skin)
    c.restore()
  }
  function frame(g,skin,t,dt,kick) {
    c.clearRect(0,0,width,height)
    c.lineJoin='round';c.lineCap='round'
    if(g)play(g,skin,dt)
    else home(t,skin,kick)
  }
  async function poster(g,skin,best,url) {
    await Promise.all([stages[g.stage][0],skin,'logo','wok','blue','gull'].map(load))
    const out=document.createElement('canvas')
    out.width=1080;out.height=1920
    const old=c;c=out.getContext('2d')
    try{
      c.scale(2.4,2.4);c.lineJoin='round'
      c.drawImage(art[stages[g.stage][0]],0,0,450,800)
      rays(225,286,420,-.2,18,.42)
      sprite('logo',225,94,426,-.04)
      ribbon(225,163,.89)
      sprite('blue',65,324,84,-.32);sprite('gull',385,257,103,.22)
      sprite('wok',237,402,303,-.06)
      sprite(skin,225,289,204,-.11)
      for(const [x,y] of [[54,234],[132,335],[297,203],[370,373]])star(x,y,12,.1)
      box(20,454,410,323,25,ink)
      box(20,449,410,322,25,milk,ink,4)
      const [title,desc]=Arcade.titleFor(g.hits)
      text(title,225,453,37,gold,ink,6,3,-.056)
      text(desc,225,506,17,ink,ink,0)
      text(g.score+' 分',225,562,59,red,ink,3,2)
      text('颠锅 '+g.hits+' 下     最长 '+g.longest+' 连准     最高 '+best+' 分',225,620,17,ink,ink,0)
      box(46,646,358,2,1,'#c18a55',null,0)
      text('不服来颠！',152,692,34,gold,ink,5,2,-.061)
      text('扫码挑战我的锅技',151,731,16,ink,ink,0)
      const qr=QR.create(url,{errorCorrectionLevel:'M'}).modules
      c.save();c.resetTransform()
      c.fillStyle=ink
      const scale=Math.floor(256/(qr.size+4))
      const xx=Math.round(345*2.4-scale*qr.size*.5), yy=Math.round(709*2.4-scale*qr.size*.5)
      for(let j=0;j<qr.size;j++)for(let i=0;i<qr.size;i++){
        if(qr.get(j,i))c.fillRect(xx+i*scale,yy+j*scale,scale,scale)
      }
      c.restore()
      return out.toDataURL('image/png')
    } finally { c=old }
  }
  async function ready(skin){
    resize()
    await Promise.all(['hero',skin,'blue','gull','wok','logo','chili'].map(load))
    const later=['cry',wide?'dusk-wide':'dusk',wide?'night-wide':'night']
    later.forEach((id,i)=>setTimeout(()=>load(id).catch(()=>{}),350+i*1100))
  }
  window.Painter={load,frame, effect, ready, reset, scene, resize, poster, toX:x=>(x-left)/sx}
})()
