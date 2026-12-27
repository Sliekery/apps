// A small, reusable tile of interlocking yarn loops. Each design starts at the lower edge.
const tiles=new Map()
function rng(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
function yarnTile(hex){
  if(tiles.has(hex))return tiles.get(hex)
  if(tiles.size>=16)tiles.delete(tiles.keys().next().value)
  const tile=document.createElement('canvas'), t=tile.getContext('2d')
  tile.width=40*10;tile.height=54
  const rand=rng(113),rgb=hex.slice(1).match(/../g).map(h=>parseInt(h,16))
  function tone(f){return 'rgb('+rgb.map(v=>Math.max(0,Math.min(255,v*f+Math.max(0,f-1)*40))).join(',')+')'}
  function fiber(x,y,dx,dy,bend,wide){
    const glow=.92+rand()*.16
    for(let i=0;i<10;i++){
      const d=(i-4.5)*wide/10
      t.strokeStyle=tone(glow*(.46+.68*Math.sin(Math.PI*(i+.5)/10)**.8+(i%2?.035:-.035)))
      t.lineWidth=wide/9+.65
      t.beginPath()
      t.moveTo(x+d,y)
      t.quadraticCurveTo(x+d+dx*.5+bend,y+dy*.5,x+dx+d,y+dy)
      t.stroke()
    }
    t.lineWidth=.85
    for(let i=0;i<8;i++){
      t.strokeStyle=i%2?'#ffffff49':'#29190850'
      let f=i/8
      t.beginPath()
      t.moveTo(x+dx*f-wide*.34+bend*.42,y+dy*f)
      t.lineTo(x+dx*f+wide*.36+bend*.42,y+dy*f-5)
      t.stroke()
    }
  }
  t.lineCap='round'
  for(let i=-1;i<=10;i++){
    let x=40*i+20+(rand()-.5)*3
    t.fillStyle=tone(.5)
    t.beginPath();t.roundRect(x-21,6,42,45,11);t.fill()
    fiber(x-3,45,-11,-33,-7,19)
    fiber(x+2,46,12,-36,6,20)
    fiber(x-20,13,16,-7,1,13)
    fiber(x-5,6,22,6,0,14)
  }
  const pixels=t.getImageData(0,0,tile.width,54)
  for(let i=0;i<pixels.data.length;i+=4){
    let delta=(rand()+rand()-1)*31
    for(let j=0;j<3;j++)pixels.data[i+j]+=delta
  }
  t.putImageData(pixels,0,0)
  tiles.set(hex,tile)
  return tile
}
function drawSwatch(canvas,colors){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const dpr=Math.max(2,Math.min(3,window.devicePixelRatio||1))
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  const ctx=canvas.getContext('2d'),rand=rng(17)
  ctx.scale(dpr,dpr)
  ctx.fillStyle='#efeae1';ctx.fillRect(0,0,w,h)
  for(let i=0;i<w*h*.19;i++){
    ctx.fillStyle=rand()>.5?'#462a1110':'#ffffff65'
    ctx.fillRect(rand()*w,rand()*h,1,1)
  }
  const x=w*.079,y=h*.086,bw=w-2*x,bh=h-2*y,step=bh/colors.length
  ctx.shadowColor='#43200c45';ctx.shadowBlur=18*dpr;ctx.shadowOffsetY=8*dpr
  ctx.fillStyle='#907e6b';ctx.fillRect(x+3,y+3,bw-6,bh-6)
  ctx.shadowColor='transparent'
  const unit=Math.max(6,Math.min(13,step)),cols=Math.round(bw/unit),dx=bw/cols
  for(let n=0;n<colors.length;n++){
    const hex=colors[n],yy=h-y-(n+1)*step,left=x+rand()*1.8-1,right=x+bw+rand()*1.8-1
    ctx.fillStyle=hex
    ctx.fillRect(left,yy,right-left,step+.35)
    if(step<2)continue
    const tile=yarnTile(hex)
    const reps=Math.ceil(step/15),sub=step/reps
    for(let r=0;r<reps;r++){
      for(let i=0;i<cols;i+=10){
        const count=Math.min(cols-i,10),jitter=rand()*.38
        ctx.drawImage(tile,0,0,count*40,54,left+i*dx,yy+r*sub-sub*.07+jitter,dx*count+.18,sub*1.28)
      }
    }
  }
  const edge=ctx.createLinearGradient(x,0,x+bw,0)
  for(let [p,v] of [[0,'#2c10092b'],[.01,'#fff2'],[.025,'#fff0'],[.96,'#19060000'],[1,'#340b0028']])edge.addColorStop(p,v)
  ctx.fillStyle=edge;ctx.fillRect(x,y,bw,bh)
}
