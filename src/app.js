(() => {
  'use strict'
  const { Match, costumes, titleFor } = Arcade
  const $ = s => document.querySelector(s)
  const root=$('#game'), shade=$('#shade'), panel=$('#panel'), view=$('#view')
  const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
  const button = (a,s,k='pill',label=s) => '<button data-act="'+a+'" class="'+k+'" aria-label="'+label+'">'+s+'</button>'
  const x = button('close',icon('close'),'disc close','关闭')
  const startBtn = button('start',icon('play')+'开颠！','pill primary','开始颠锅')
  const homeBtn = button('back',icon('homeIcon'),'disc','回到首页')
  const stats = data=>'<div class="stats">'+data.map(([val,key])=>'<div><b>'+val+'</b>'+key+'</div>').join('')+'</div>'
  const img = (id,k='')=>'<img class="'+k+'" src="'+(window.ART?.[id]||'assets/art/'+id+'.webp')+'" alt="">'
  const card = (title,body,close=true)=>'<div class="paper">'+(close?x:'')+'<h2>'+title+'</h2>'+body+'</div>'
  const site='https://tangyihang-jiayou.github.io/junzi-fly/'
  let record = {score:0,hits:0,streak:0,games:0,skin:0}
  const challenge = Math.floor(Number(new URLSearchParams(location.search).get('beat'))||0)
  const hasChallenge = challenge>0 && challenge<1e7
  const key = 'junzi.best.v1'
  try {
    const old=JSON.parse(localStorage.getItem(key))
    for(const k in record) if(Number.isSafeInteger(old?.[k]) && old[k]>=0) record[k]=old[k]
  }catch{}
  if(!costumes[record.skin]||costumes[record.skin][2]>record.hits) record.skin=0
  function save(){
    try{localStorage.setItem(key,JSON.stringify(record))}catch{}
    $('#best').textContent=record.score
  }
  let page='loading',panelType='',game=null,sessionSkin,skin=costumes[record.skin][0]
  let now=0,kick=0,t0,acc=0,toastTimer,keys=new Set(),posterData='',drag=null
  let best=false,unlocked='',lastBtn
  function toast(s){
    const el=$('#toast')
    el.textContent=s;el.classList.add('show')
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),1900)
  }
  function change(p){
    root.dataset.page=page=p
    Painter.resize();loop.invalid=true
    keys.clear();drag=null;acc=0
  }
  function show(id,html){
    if(shade.hidden)lastBtn=document.activeElement
    panelType=id;shade.hidden=false
    panel.innerHTML=html
    panel.setAttribute('aria-label',panel.querySelector('h2')?.textContent||'战绩海报')
    ;(panel.querySelector('.primary')||panel.querySelector('button'))?.focus({preventScroll:true})
    for(const el of [$('#home'),$('header')])el.inert=true
  }
  function hide(){
    shade.hidden=true;panelType=''
    panel.replaceChildren()
    for(const el of [$('#home'),$('header')])el.inert=false
    lastBtn?.focus({preventScroll:true})
  }
  function toHome(){
    hide()
    game=null;Painter.reset()
    change('home')
    Sound.music(false);Sound.pause(false)
    $('#tagline').textContent=hasChallenge?'好友颠了 '+challenge+' 分，等你来破！':matchMedia('(pointer:fine)').matches?'移动鼠标或按 ← →，接住菌子！':'左右滑动，别让菌子落地！'
  }
  function start(){
    hide();change('play');Painter.reset()
    sessionSkin=skin
    game=new Match(onGame)
    $('#announce').textContent='左右移动锅，接住菌子'
    Sound.pause(false);Sound.music(true);Sound.fx('start')
    posterData=''
  }
  function onGame(type,data={}){
    if(type==='end')return finish()
    Painter.effect(type,data,game)
    Sound.fx(type==='save'?'blue':type,game.combo)
    if(['perfect','miss','fever'].includes(type)&&navigator.vibrate) {
      try{navigator.vibrate(type==='perfect'?12:type==='miss'?45:[20,26,22])}catch{}
    }
    if(['perfect','bounce','miss','save'].includes(type))
      $('#announce').textContent=game.score+'分，颠了'+game.hits+'下，还剩'+game.lives+'颗心'
  }
  function pause(){
    if(page!=='play')return
    change('pause')
    Sound.pause(true)
    show('pause',card('歇口气',img('blue','mascot')+stats([[game.score,'得分'],[game.hits,'颠锅次数'],[game.lives,'剩余爱心']])+
      '<div class="row">'+homeBtn+button('resume',icon('play')+'继续颠','pill primary','继续颠锅')+button('start',icon('again'),'disc','重新开始')+'</div>',false))
  }
  function resume(){
    hide();change('play')
    Sound.pause(false)
    t0=performance.now()
  }
  function finish(){
    change('end')
    best=game.score>record.score
    unlocked=costumes.filter(a=>a[2]>record.hits&&a[2]<=game.hits).map(a=>a[1]).join('、')
    record.score=Math.max(record.score,game.score)
    record.hits=Math.max(record.hits,game.hits)
    record.streak=Math.max(record.streak,game.longest)
    record.games++
    save()
    Sound.music(false);Sound.fx('result')
    report()
  }
  function report(){
    const [title,desc]=titleFor(game.hits)
    const badge=hasChallenge?(game.score>challenge?'挑战成功！':'目标 '+challenge+' 分'):(best?'刷新纪录！':'最高 '+record.score+' 分')
    show('report','<div class="paper outcome">'+img(game.hits>=15?sessionSkin:'cry','mascot')+
      '<h2>'+title+'</h2><p>'+desc+'</p><span class="stamp">'+badge+'</span>'+
      '<div class="points">'+game.score+'</div>'+
      stats([[game.hits,'颠锅次数'],[game.longest,'最长连准'],[game.fevers,'炸锅次数']])+
      (unlocked?button('skins','新解锁 · '+unlocked+' ›','sub'):'')+
      '<div class="row">'+homeBtn+button('start',icon('again')+'再颠一局','pill primary','再颠一局')+
      button('skins',icon('shirt'),'disc','换菌')+'</div>'+
      '<div class="row">'+button('poster','晒战绩')+button('challenge','挑战好友')+'</div></div>')
  }
  function menu(type){
    if(type==='help'){
      const lines=[
        ['wok','左右移锅，接住菌子','用手指滑、移动鼠标或按方向键。漏接三次就翻锅。'],
        ['chili','正中锅心，攒满火力','对准锅心黄点或撞辣椒，攒满三格，接下来三颠大锅双倍分。'],
        ['blue','小蓝人替你接锅','碰到小蓝人能救一次漏接，重复碰到有额外加分。'],
        ['gull','提防红嘴鸥','被撞会突然变向，炸锅时反过来撞飞它！']
      ]
      show(type,card('颠锅秘籍','<div class="tips">'+lines.map(([id,a,b])=>'<div>'+img(id)+'<section><b>'+a+'</b><small>'+b+'</small></section></div>').join('')+'</div>'+startBtn+'<p class="sub">游戏纯属虚构，野生菌不可随意采食。</p>'))
    }
    if(type==='record'){
      show(type,card('我的颠锅纪录',img(skin,'mascot')+'<div class="points">'+record.score+'</div><p>历史最高分</p>'+
      stats([[record.hits,'单局最多颠'],[record.streak,'最长连准'],[record.games,'完成局数']])+startBtn))
    }
    if(type==='skins'){
      const tiles=costumes.map(([id,name,min],i)=>{
        const lock=record.hits<min
        return button('skin'+i,img(id)+'<b>'+name+'</b><small>'+(lock?'单局颠 '+min+' 下':i===record.skin?'使用中':'点击换上')+'</small>','tile '+(lock?'locked':i===record.skin?'selected':''),name)
      })
      show(type,card('今天颠哪朵？','<div class="wardrobe">'+tiles.join('')+'</div><p class="sub">单局纪录已达 '+record.hits+' 颠</p>'+startBtn))
    }
  }
  function close(){
    if(panelType==='pause')resume()
    else if(panelType==='report')toHome()
    else if(page==='end')report()
    else hide()
  }
  function setSound(){
    $('#sound').innerHTML=icon(Sound.muted?'mute':'speaker')
    $('#sound').setAttribute('aria-label',Sound.muted?'开启声音':'关闭声音')
  }
  async function share(){
    const url=site+'?beat='+game.score
    const title='菌子飞了！'
    const line='我在云南颠了 '+game.hits+' 下，拿下 '+game.score+' 分。你能接几锅？'
    try{
      if(navigator.share)await navigator.share({title,text:line,url})
      else if(navigator.clipboard){await navigator.clipboard.writeText(line+' '+url);toast('挑战链接已复制，发给朋友吧！')}
      else throw Error()
    }catch(e){
      if(e.name==='AbortError')return
      show('link',card('挑战好友','<p>长按或选中复制链接</p><input readonly style="user-select:text;-webkit-user-select:text;width:100%;padding:1em" value="'+url+'">'+button('close','返回')))
      panel.querySelector('input').select()
    }
  }
  async function poster(){
    if (!posterData){
      try{posterData=await Painter.poster(game,sessionSkin,record.score,site+'?beat='+game.score)}
      catch{toast('海报加载失败，请联网重试');return}
    }
    if(page!=='end'||panelType!=='report')return
    show('poster','<img class="poster" alt="颠锅战报，长按保存" src="'+posterData+'"><div class="row">'+button('close','返回')+button('save',icon('saveIcon')+'保存战报','pill primary','保存战报')+'</div>')
  }
  function act(a) {
    Sound.init()
    if(a==='sound'){ Sound.toggle();setSound() }
    if(a!=='start')Sound.fx('click')
    if(a==='pause')pause()
    else if(a==='resume')resume()
    else if(a==='close')close()
    else if(a==='start')start()
    else if(a==='back')toHome()
    else if(a==='challenge')share()
    else if(a==='poster')poster()
    else if(a==='save'){
      const link=document.createElement('a')
      link.href=posterData;link.download='菌子飞了-'+game.score+'分.png'
      document.body.append(link);link.click();link.remove()
      if(matchMedia('(pointer:coarse)').matches)toast('也可长按海报保存')
    }
    else if(a.startsWith('skin')&&a!=='skins'){
      const i=Number(a.slice(4)),[id,name,min]=costumes[i]
      if(min>record.hits)return toast('单局再多颠 '+(min-record.hits)+' 下就能解锁')
      Painter.load(id).then(()=>{
        if(panelType!=='skins')return
        record.skin=i;skin=id;save()
        toast('换上了'+name)
        close()
        kick=1
      }).catch(()=>toast('加载失败，请重试'))
    }else if(['skins','record','help'].includes(a))menu(a)
  }
  root.addEventListener('click',e=>{
    const el=e.target.closest('[data-act]')
    if(el)act(el.dataset.act)
    else if(e.target===shade&&panelType!=='report')close()
  })
  function move(e) {
    if(page==='play'&&(e.pointerType==='mouse'||drag===e.pointerId))
      game.aim(Painter.toX(e.clientX))
  }
  view.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return
    if(page==='home'){
      const h=view.clientHeight
      if(e.clientY>.28*h&&e.clientY<.69*h){
        Sound.init();Sound.fx('bounce');kick=1
      }
    }else if(page==='play'){
      drag=e.pointerId
      view.setPointerCapture(e.pointerId);move(e)
    }
  })
  view.addEventListener('pointermove',move)
  view.addEventListener('lostpointercapture',()=>{ drag=null })
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return
    if(e.code==='Tab'&&!shade.hidden){
      const all=Array.from(panel.querySelectorAll('button,input'))
      const next=(all.indexOf(document.activeElement)+(e.shiftKey?-1:1)+all.length)%all.length
      all[next]?.focus();e.preventDefault();return
    }
    if(['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(e.code)){
      keys.add(e.code);e.preventDefault()
    }
    if(e.repeat)return
    if(e.key==='Escape'||e.code==='KeyP'){
      if(page==='play')act('pause')
      else if(!shade.hidden)act('close')
    }
    if(e.code==='Space'||e.code==='Enter'){
      if(document.activeElement?.matches('button:focus-visible'))return
      e.preventDefault()
      if((page==='home'&&!panelType)||panelType==='report')act('start')
      else if(page==='play')act('pause')
      else if(page==='pause')act('resume')
    }
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  window.addEventListener('blur',()=>{keys.clear();if(page==='play')pause()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&page==='play')pause()})
  window.addEventListener('resize',Painter.resize)
  const fixed=1/120
  function loop(ts){
    const dt=Math.min(.067,Math.max(0,(ts-(t0??ts))*.001))
    t0=ts;now+=dt;kick=Math.max(0,kick-dt*1.78)
    if(page==='play'){
      acc+=dt
      const dir=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'))
      while(acc>=fixed && page==='play'){
        if(dir)game.aim(game.wok.target+dir*fixed*588)
        game.step(fixed);acc-=fixed
      }
    }
    if(page==='play'||page==='home'||loop.invalid){
      Painter.frame(game,sessionSkin&&game?sessionSkin:skin,now,page==='play'?dt:0,kick)
      loop.invalid=false
    }
    requestAnimationFrame(loop)
  }
  window.addEventListener('resize',()=>{loop.invalid=true})
  Painter.ready(skin).then(()=>{
    save();setSound();toHome()
    requestAnimationFrame(loop)
  }).catch(()=>{
    $('#loading').innerHTML='<span>锅还没热好</span>'+button('reload','重新加载')
    $('#loading button').onclick=()=>location.reload()
  })
})()
