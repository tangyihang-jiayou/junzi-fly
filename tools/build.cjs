// The production entry loads in one request. HD landscapes and unlockable skins
// can arrive later. The second output bundles everything for offline play.
const fs = require('node:fs')
const path = require('node:path')
const site = path.resolve(__dirname,'..')
const read = (file, encoding) => fs.readFileSync(path.join(site,file),encoding)
const offline = path.resolve(process.argv[2]||path.join(site,'..','菌子飞了！.html'))
const inline = (file,type) => 'data:'+type+';base64,'+read(file).toString('base64')
const art = Object.fromEntries(fs.readdirSync(path.join(site,'assets/art'))
  .filter(f=>f.endsWith('.webp')).map(f=>[f.slice(0,-5),inline('assets/art/'+f,'image/webp')]))
const css = read('src/game.css','utf8').replace(/url\(\.\.\/(assets\/fonts\/[^)]+)\)/g,
  (_,file)=>'url('+inline(file,'font/woff2')+')')
const previews = '#land{background-size:100% 100%;background-image:url('+art['day-preview']+')}'+
  '@media(min-aspect-ratio:102/100){#land{background-image:url('+art['day-wide-preview']+')}}'
const core = ['hero','blue','gull','chili','wok','logo']
function build(output, full) {
  const sprites = Object.fromEntries(Object.entries(art).filter(([name])=>
    full ? !name.endsWith('-preview') : core.includes(name)))
  const page = read('game.html','utf8')
    .replace(/<link rel="preload".*\n/g,'')
    .replace(/<meta property="og:image".*\n/g, line=>full?'':line)
    .replaceAll('assets/art/icon.webp',art.icon)
    .replace('<link rel="stylesheet" href="src/game.css">',()=>'<style>'+css+(full?'':previews)+'</style>')
    .replace('<script src="src/sound.js">',()=>'<script>window.ART='+JSON.stringify(sprites)+'</script>\n<script src="src/sound.js">')
    .replace(/<script src="([^"]+)"><\/script>/g, (_,file)=>{
      let js=read(file,'utf8')
      if(full && file==='src/sound.js')js=js.replace('assets/audio/wok.mp3',()=>inline('assets/audio/wok.mp3','audio/mpeg'))
      return '<script>'+js+'\n</script>'
    })
  fs.writeFileSync(output,page)
  console.log(path.basename(output),fs.statSync(output).size)
}
build(path.join(site,'index.html'),false)
build(offline,true)
