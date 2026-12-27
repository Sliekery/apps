'use strict'
const $=id=>document.getElementById(id)
const paths={
  up:'M6 15l6-6 6 6',down:'M6 9l6 6 6-6',x:'M6 6l12 12M6 18L18 6',
  external:'M6 18L18 6M6 6h12v12',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
  palette:'M12 3a9 9 0 1 0 0 18c5 0-3-7 4-7h2c5 0 4-11-6-11ZM7 12h.2M10 8h.2M15 8h.2',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list:'M3 6h1m4 0h13M3 12h1m4 0h13M3 18h1m4 0h13',
  undo:'M9 5l-6 6 6 6M3 11h11a7 7 0 0 1 7 7',
  shuffle:'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q2 0 5-4m4-5q2-3 4-3h3m-3-3 3 3-3 3',
  link:'M10 13.8a4.5 4.5 0 0 0 6.4 0l4-4a4.5 4.5 0 0 0-6.4-6.4l-2 2M14 10a4.5 4.5 0 0 0-6.4 0l-4 4a4.5 4.5 0 0 0 6.4 6.4l2-2',
  print:'M6 8V3h12v5M6 18H3V8h18v10h-3M6 14h12v7H6zM17 11h1'
}
function icon(name,size=17){
  return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'
}
document.querySelectorAll('i[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon,i.closest('.actions')?20:16))
const palettes={
  'Fireside':[['Paprika','#b84c32'],['Oatmeal','#f4e3bf'],['Deep teal','#22575b'],['Marigold','#dda03c']],
  'Coast':[['Midnight','#213957'],['Foam','#faf1de'],['Lagoon','#539d9a'],['Sky','#9bc4de']],
  'Meadow':[['Pine','#315843'],['Sage','#9ea985'],['Butter','#f8db93'],['Linen','#fff0d4'],['Clay','#ce7556']],
  'Orchard':[['Mulberry','#68283f'],['Rose','#ce6977'],['Peach','#f8b687'],['Blush','#ffe4d5']],
  'Ink & paper':[['Ink','#30343c'],['Paper','#f9f2df']]
}
const defaults=()=>({y:structuredClone(palettes.Fireside),n:40,w:[2,4,6],lock:true,seed:73})
const preset=[1,2,3,4,6,8],store='rowtap.stripes.v1',historyStack=[]
let s=defaults(),plan=[],error='',timer,frame
function note(msg){clearTimeout(timer);$('notice').textContent=msg;timer=setTimeout(()=>$('notice').textContent='',2500)}
function valid(v){
  return v&&Number.isInteger(v.n)&&v.n>0&&v.n<=999&&typeof v.lock==='boolean'&&Number.isInteger(v.seed)&&v.seed>=0&&v.seed<=4294967295&&
    Array.isArray(v.y)&&v.y.length>=2&&v.y.length<=8&&v.y.every(p=>Array.isArray(p)&&p.length===2&&typeof p[0]==='string'&&p[0].length<=30&&!/[\u0000-\u001f]/.test(p[0])&&typeof p[1]==='string'&&/^#[a-f0-9]{6}$/i.test(p[1]))&&
    Array.isArray(v.w)&&v.w.length>0&&v.w.length<=16&&v.w.every(x=>Number.isInteger(x)&&x>0&&x<=999)&&new Set(v.w).size===v.w.length
}
function generate(v){
  // Only draw a stripe when the remaining length has an exact solution.
  const possible=[true],random=rng(v.seed),a=[]
  for(let row=1;row<=v.n;row++)possible[row]=v.w.some(k=>k<=row&&possible[row-k])
  if(!possible[v.n])return []
  const pick=arr=>arr[Math.floor(arr.length*random())]
  let start=1,last=-1
  while(start<=v.n){
    const len=pick(v.w.filter(k=>possible[v.n-start+1-k]))
    const color=v.lock?a.length%v.y.length:pick(v.y.map((_,i)=>i).filter(i=>i!==last))
    a.push({start,end:start+len-1,color,len})
    last=color;start+=len
  }
  return a
}
function save(){
  if(error||location.hash)return
  try{localStorage.setItem(store,JSON.stringify(s))}catch{}
}
function remember(){
  if(!error)historyStack.push(JSON.stringify(s))
  if(historyStack.length>40)historyStack.shift()
  if(location.hash)history.replaceState(null,'',location.pathname+location.search)
}
function edit(fn,full=false){remember();fn();render(full)}
function yarn(i){return s.y[i][0].trim()||'Color '+(i+1)}
function el(tag,txt){let e=document.createElement(tag);e.textContent=txt;return e}
function controls(){
  $('rows').value=s.n;$('lock').checked=s.lock
  $('yarns').replaceChildren()
  s.y.forEach(([name,hex],i)=>{
    const row=el('div','');row.className='yarn'
    const dot=el('label','');dot.className='dot';dot.style.backgroundColor=hex
    const col=document.createElement('input');col.type='color';col.value=hex;col.setAttribute('aria-label','Pick color '+(i+1))
    dot.append(col)
    const field=document.createElement('input');field.className='name';field.value=name;field.maxLength=30;field.placeholder='Color '+(i+1);field.setAttribute('aria-label','Yarn name '+(i+1))
    for(const [input,j] of [[field,0],[col,1]]){
      let changed=false
      input.oninput=()=>{
        if(!changed){remember();changed=true}
        if(j===1&&Object.values(palettes).flat().some(p=>p[0]===field.value)){field.value='Yarn '+(i+1);s.y[i][0]=field.value}
        s.y[i][j]=input.value
        dot.style.backgroundColor=s.y[i][1]
        render()
      }
      input.onchange=()=>{changed=false}
    }
    row.append(dot,field)
    for(const [symbol,label,d] of [['up','Move up',-1],['down','Move down',1],['x','Remove',0]]){
      const b=el('button','');b.innerHTML=icon(symbol);b.setAttribute('aria-label',label+' color '+(i+1))
      b.disabled=d?!s.y[i+d]:s.y.length<=2
      b.onclick=()=>{edit(()=>{if(d)[s.y[i],s.y[i+d]]=[s.y[i+d],s.y[i]];else s.y.splice(i,1)},true)
        $('yarns').children[Math.min(i+d,s.y.length-1)].querySelector('.name').focus({preventScroll:true})}
      row.append(b)
    }
    $('yarns').append(row)
  })
  $('add').disabled=s.y.length>=8
  $('other').value=s.w.join(', ')
}
function widths(){
  const allowed=[...new Set([...preset,...s.w])].sort((a,b)=>a-b)
  $('widths').replaceChildren()
  for(let w of allowed.filter(x=>x>=1&&x<=999)){
    let b=el('button',w);b.setAttribute('aria-pressed',s.w.includes(w))
    b.onclick=()=>{edit(()=>{s.w=s.w.includes(w)?s.w.filter(x=>x!==w):[...s.w,w].sort((a,b)=>a-b);$('other').value=s.w.join(', ')})
      const next=[...$('widths').children].find(e=>e.textContent===String(w));next?.focus({preventScroll:true})}
    $('widths').append(b)
  }
}
function table(print=false){
  const t=document.createElement('table')
  t.innerHTML='<thead><tr><th>Rows</th><th>Yarn color</th><th>Width</th></tr></thead>'
  const body=t.createTBody()
  for(let p of plan){
    const r=body.insertRow(),dot=el('span','');dot.className='chip';dot.style.backgroundColor=s.y[p.color][1]
    r.insertCell().textContent=(print?'☐  ':'')+ (p.len===1?p.start:p.start+'–'+p.end)
    r.insertCell().append(dot,yarn(p.color))
    r.insertCell().textContent=p.len
  }
  return t
}
function paint(){
  cancelAnimationFrame(frame)
  if(!error&&!$('canvas').hidden)frame=requestAnimationFrame(()=>drawSwatch($('canvas'),plan.flatMap(p=>Array(p.len).fill(s.y[p.color][1]))))
}
function render(full=false){
  if(full)controls()
  widths()
  error=!Number.isInteger(s.n)||s.n<1||s.n>999?'Enter a row total between 1 and 999.':
    !s.w.length?'Select at least one stripe width.':
    !valid(s)?'Use up to 16 different whole widths between 1 and 999, separated by commas.':''
  plan=error?[]:generate(s)
  if(!error&&!plan.length)error='These widths can’t add up to '+s.n+' rows. Include a width of 1 or change the total.'
  $('error').textContent=error;$('error').hidden=!error
  $('stats').textContent=error?'Check your settings':[s.n,plan.length,new Set(plan.map(p=>p.color)).size].map((n,i)=>n+' '+['row','stripe','color'][i]+(n===1?'':'s')).join(' · ')
  $('undo').disabled=!historyStack.length
  for(let id of ['share','send','shuffle','print'])$(id).disabled=!!error
  $('minus').disabled=s.n<=1;$('plus').disabled=s.n>=999
  if(!$('guide').hidden){$('guide').replaceChildren(table());$('guide').scrollTop=0}
  paint();save()
}
for(const k of Object.keys(palettes))$('pal').add(new Option(k,k))
$('pal').onchange=e=>edit(()=>{s.y=structuredClone(palettes[e.target.value]);e.target.value=''},true)
$('add').onclick=()=>{edit(()=>{s.y.push(['Yarn '+(s.y.length+1),['#843951','#aca56e','#6588b2','#8a664c','#a07287','#293b54'][s.y.length-2]])},true);$('yarns').lastChild.querySelector('.name').select()}
$('lock').onchange=e=>edit(()=>s.lock=e.target.checked)
$('rows').oninput=e=>edit(()=>s.n=Number(e.target.value))
for(const [id,d] of [['plus',1],['minus',-1]])$(id).onclick=()=>edit(()=>{s.n=Math.min(999,Math.max(1,Math.round(s.n)+d));$('rows').value=s.n})
$('custom').onclick=()=>{
  $('customBox').hidden=!$('customBox').hidden
  if(!$('customBox').hidden)$('other').select()
}
$('other').oninput=e=>edit(()=>{let raw=e.target.value.trim();s.w=raw===''?[]:/^\d+(\s*,\s*\d+)*$/.test(raw)?[...new Set(raw.split(',').map(Number))].sort((a,b)=>a-b):[0]})
$('reset').onclick=()=>edit(()=>{s=defaults();$('customBox').hidden=true},true)
$('undo').onclick=()=>{s=JSON.parse(historyStack.pop());render(true)}
$('shuffle').onclick=()=>{
  const current=JSON.stringify(plan)
  for(let n=0;n<40;n++){
    let seed=crypto.getRandomValues(new Uint32Array(1))[0]
    if(JSON.stringify(generate({...s,seed}))!==current){edit(()=>s.seed=seed);return}
  }
  note('Try another width or unlock the color order for more variations.')
}
for(const id of ['cloth','list'])$(id).onclick=()=>{
  const show=id==='list'
  $('canvas').hidden=show;$('guide').hidden=!show
  $('title').textContent=show?'Pattern':'Preview'
  $('orientation').hidden=show
  $('cloth').setAttribute('aria-pressed',!show);$('list').setAttribute('aria-pressed',show)
  render()
}
function modal(title,...items){
  $('modalTitle').textContent=title;$('content').replaceChildren(...items);$('dialog').showModal()
}
$('dialog').setAttribute('aria-labelledby','modalTitle')
$('share').onclick=async()=>{
  const url=location.href.split('#')[0]+'#v1='+encodeURIComponent(JSON.stringify(s))
  try{await navigator.clipboard.writeText(url);note('Pattern link copied')}
  catch{let input=document.createElement('input');input.value=url;input.readOnly=true;modal('Copy this pattern link',input);input.select()}
}
$('print').onclick=()=>window.print()
window.onbeforeprint=()=>{
  if(error){$('paper').replaceChildren(el('p',error));return}
  let strip=el('div','')
  strip.style.background='linear-gradient(to right,'+plan.map(p=>s.y[p.color][1]+' '+100*(p.start-1)/s.n+'% '+100*p.end/s.n+'%').join(',')+')'
  const totals=s.y.map((y,i)=>yarn(i)+' · '+plan.filter(p=>p.color===i).reduce((n,p)=>n+p.len,0)+' rows')
  $('paper').replaceChildren(el('h1','Rowtap / Stripe pattern'),el('p',$('stats').textContent),strip,el('p',totals.join('   /   ')),table(true),el('p','sliekery.github.io/apps/rowtap/stripe-generator/'))
}
function rowLink(){
  const q=new URLSearchParams({n:'Striped blanket',g:s.n})
  const changes=plan.slice(1)
  // Group equal intervals of the same color. Stop at a complete prefix.
  const groups=[]
  const latest=new Map()
  let count=0
  for(const p of changes){
    const previous=latest.get(p.color)
    if(previous&&(previous.length===1||p.start-previous.at(-1)===previous[1]-previous[0])){
      previous.push(p.start)
    }else{
      if(groups.length===12)break
      const starts=[p.start]
      groups.push({starts,color:p.color})
      latest.set(p.color,starts)
    }
    count++
  }
  for(const {starts,color} of groups){
    const rule=starts.length===1?starts[0]:[starts[0],starts[1]-starts[0],starts.length].join('.')
    q.append('r',rule+'~Switch to '+yarn(color))
  }
  if(q.toString().length<=1800)return {url:'rowtap://count?'+q,count}
  q.delete('r')
  count=0
  for(const p of changes.slice(0,12)){
    const value=p.start+'~Switch to '+yarn(p.color)
    const test=new URLSearchParams(q);test.append('r',value)
    if(test.toString().length>1800)break
    q.append('r',value);count++
  }
  return {url:'rowtap://count?'+q,count}
}
$('send').onclick=()=>{
  const {url,count}=rowLink()
  const a=el('a','Open in Rowtap');a.href=url;a.className='primary'
  const b=el('a','Get Rowtap on the App Store');b.href='https://apps.apple.com/app/id6826620057'
  const info=el('p','Start with '+yarn(plan[0].color)+'. Open this page on your iPhone with Rowtap installed to import your '+s.n+'-row goal.')
  const details=el('p',count?'The link includes '+(count===plan.length-1?count:'the first '+count+' of '+(plan.length-1))+(count===1?' color change':' color changes')+' as reminders. Keep this page for the full guide.':'This pattern uses a single stripe.')
  const simple=el('a','Import the row goal only');simple.href='rowtap://count?n=Striped+blanket&g='+s.n
  modal('Follow your stripes',info,details,a,...(count?[simple]:[]),b)
}
document.addEventListener('click',e=>{if(!$('more').contains(e.target))$('more').open=false})
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('more').open=false})
function loadPlan(){
  let shared=location.hash.startsWith('#v1=')
  try{
    let raw=shared?decodeURIComponent(location.hash.slice(4)):localStorage.getItem(store)
    if(raw){let data=JSON.parse(raw);if(!valid(data)||!generate(data).length)throw Error();s={y:data.y,n:data.n,seed:data.seed,w:data.w,lock:data.lock}}
  }catch{if(shared)note('That link is invalid. Showing a local pattern instead.')}
  render(true)
}
$('jump').onclick=()=>$('result').scrollIntoView({block:'start'})
window.onhashchange=loadPlan
new ResizeObserver(paint).observe($('canvas').parentElement)
loadPlan()
