const $=s=>document.querySelector(s),main=$('main'),nav=$('nav'),find=$('#find'),dlg=$('dialog'),store=localStorage
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let marks=JSON.parse(store.qBookmarks||'[]'),notes=[],tab=0
const defaults={theme:'auto',paper:0,color:0,face:'bm',size:19,lh:1.6,nameFace:'bg',showNotes:true,showRuby:true,showHead:true,auto:false,debug:false}
// Migrate only previously shipped defaults. Preserve custom reader choices.
if(!store.qrEdition2){
 if(store.qrlh==='1.9')store.qrlh='1.6'
 if(store.qrnameFace==='italic')store.qrnameFace='bg'
 store.qrEdition2='1'
}
const cfg={...defaults},system=matchMedia('(prefers-color-scheme:light)')
const papers=[['기본','',''],['종이','#fff7e6','#30271e'],['세이지','#e3f0e7','#172c24'],['회색','#efefef','#262626'],['순색','#ffffff','#000000']]
const colors=[['비취','#176348','#a5dec4'],['남색','#214991','#adcaff'],['빨강','#a13140','#ffadb5'],['보라','#70449d','#d6b2ff'],['금빛','#835812','#ebcc92']]
const modes={auto:'시스템',light:'라이트',dark:'다크'}
const faces=[...$('#face').options].map(o=>o.value)
for(const opt of $('#face').options)$('#nameFace').append(opt.cloneNode(true))
function valid(k,v){
 const choices={theme:Object.keys(modes),paper:papers.map((_,i)=>i),color:colors.map((_,i)=>i),face:faces,nameFace:['italic',...faces]}
 if(choices[k])return choices[k].includes(v)
 if(k==='size')return Number.isInteger(v)&&v>=14&&v<=36
 if(k==='lh')return typeof v==='number'&&v>=1.3&&v<=2.6
 return typeof v==='boolean'
}
for(const [k,d] of Object.entries(defaults)){
 let raw=store['qr'+k]
 if(raw==null)continue
 const value=typeof d==='number'?Number(raw):typeof d==='boolean'?raw==='true':raw
 if(valid(k,value))cfg[k]=value
}
const tell=msg=>$('#status').textContent=msg
$('#modes').innerHTML=Object.entries(modes).map(([k,label])=>'<button data-theme="'+k+'">'+label+'</button>').join('')
for(const [k,label] of [['size','글자 크기'],['lh','줄 간격']]){
 $('#steps').insertAdjacentHTML('beforeend','<div class="row">'+label+'<div class="step">'+['줄이기','초기화','늘리기'].map((name,i)=>'<button aria-label="'+label+' '+name+'" data-key="'+k+'" data-step="'+(i-1)+'">'+['−','','＋'][i]+'</button>').join('')+'</div></div>')
}
for(const [k,label] of [['showRuby','이름 위 병기'],['showHead','소제목']]){
 $('#reading').insertAdjacentHTML('beforeend','<label class="row">'+label+'<input type="checkbox" role="switch" id="'+k+'"></label>')
}
function apply(){
 const light=cfg.theme==='light'||(cfg.theme==='auto'&&system.matches)
 const root=document.documentElement,style=root.style,mode=light?1:2
 root.classList.toggle('light',light)
 for(const [k,v] of Object.entries(cfg)){
  store['qr'+k]=v
  const el=$('#'+k)
  if(el?.type==='checkbox')el.checked=v
 }
 root.classList.toggle('nameGothic',cfg.nameFace!=='italic')
 $('#nameFace').value=cfg.nameFace
 style.setProperty('--nameFace',cfg.nameFace==='italic'?cfg.face:cfg.nameFace)
 $('#face').value=cfg.face
 $('#toggleNotes').setAttribute('aria-pressed',cfg.showNotes)
 for(const k of ['Notes','Ruby','Head'])root.classList.toggle('hide'+k,!cfg['show'+k])
 for(const [k,v] of Object.entries({face:cfg.face,size:cfg.size+'px',lh:cfg.lh,paper:papers[cfg.paper][mode],green:colors[cfg.color][mode],accent:colors[cfg.color||4][mode]}))style.setProperty('--'+k,v)
 document.querySelectorAll('[data-theme]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.theme===cfg.theme))
 for(const [k,list] of [['paper',papers],['color',colors]]){
  const area=$('#'+k+'s')
  if(!area.children.length)area.innerHTML=list.map(([label],i)=>'<button data-'+k+'="'+i+'"><i aria-hidden="true"></i>'+label+'</button>').join('')
  Array.from(area.children).forEach((el,i)=>{
   el.setAttribute('aria-pressed',i===cfg[k])
   el.style.setProperty('--sw',list[i][mode]||'var(--base)')
   el.style.setProperty('--check',(k==='paper')===light?'#14241d':'#fff')
  })
 }
 for(const k of ['size','lh'])$('[data-key="'+k+'"][data-step="0"]').textContent=k==='size'?cfg.size+'px':cfg.lh.toFixed(1)
 $('#diag').textContent=cfg.debug?'로컬 읽기 · '+index.length+'절 · '+notes.length+'개 주석(현재 장) · '+marks.length+'개 북마크 · '+(navigator.wakeLock?'화면 유지 지원':'화면 유지 미지원'):''
}
system.onchange=apply
$('section').onclick=e=>{
 const d=e.target.closest('button')?.dataset
 if(!d)return
 for(const k of ['theme','paper','color'])if(k in d)cfg[k]=k==='theme'?d[k]:Number(d[k])
 if(d.key){
  const k=d.key,x=Number(d.step),v=x?Number((cfg[k]+x*(k==='size'?1:.1)).toFixed(1)):defaults[k]
  if(valid(k,v))cfg[k]=v
 }
 apply()
}
$('section').onchange=e=>{
 const el=e.target
 if(Object.hasOwn(defaults,el.id)){cfg[el.id]=el.type==='checkbox'?el.checked:el.value;apply()}
}
const wide=matchMedia('(min-width:1000px)')
wide.onchange=()=>{if(dlg.open&&!dlg.classList.contains('note')){dlg.close();showPanel(false,'읽기 설정')}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dlg.open&&!dlg.matches(':modal'))dlg.close()})
function showPanel(isNote,title){
 if(dlg.open&&isNote!==dlg.classList.contains('note'))dlg.close()
 $('section').hidden=isNote;$('.sheet').hidden=!isNote
 dlg.classList.toggle('note',isNote)
 $('#panelTitle').textContent=title
 if(!dlg.open){if(!isNote&&wide.matches)dlg.show();else dlg.showModal()}
 dlg.scrollTop=0
}
$('#settings').onclick=()=>keepPosition(()=>{if(dlg.open)dlg.close();else{tell('');apply();showPanel(false,'읽기 설정')}})
$('#close').onclick=()=>keepPosition(()=>dlg.close())
dlg.addEventListener('click',e=>{
 if(e.target!==dlg)return
 const r=dlg.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()
})
let noteId=0
function modal(id){
 noteId=id
 const marker=$('[data-note="'+id+'"]')
 const v=verses.filter(el=>el.compareDocumentPosition(marker)&4).at(-1)
 const num=Number(v?.textContent||1)
 const text=index.find(r=>r.n===current&&r.v===num)?.t||''
 $('#excerpt').innerHTML=location.hash==='#intro'?'<small>서론 · 서문</small>'+esc(marker.parentElement.textContent):'<small>'+current+'장 '+esc(books[current-1].name)+' · '+num+'절</small>'+esc(text)
 $('#excerpt').scrollTop=0
 $('#note').innerHTML=format(notes[id-1].trim())
 $('#prev').disabled=id===1;$('#next').disabled=id===notes.length
 $('#copy').textContent='주석 복사'
 showPanel(true,'주석 '+id+' / '+notes.length)
}
$('#prev').onclick=()=>modal(noteId-1)
$('#next').onclick=()=>modal(noteId+1)
$('#copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('#note').innerText);$('#copy').textContent='복사됨'}
 catch{const range=document.createRange();range.selectNodeContents($('#note'));getSelection().removeAllRanges();getSelection().addRange(range);$('#copy').textContent='직접 복사'}
}
let lock,until=0,timer,hiddenAt=0
async function wake(){
 if(lock){await lock.release();lock=null}
 if(Date.now()>=until||document.hidden)return
 try{lock=await navigator.wakeLock.request('screen')}
 catch{until=0;$('#awake').value='0';tell('이 브라우저에서 화면 유지를 허용하지 않았어요.')}
}
$('#awake').onchange=e=>{
 clearTimeout(timer)
 const ms=Number(e.target.value)*60000
 until=Date.now()+ms;wake()
 if(ms)timer=setTimeout(()=>{$('#awake').value='0';wake()},ms)
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)hiddenAt=Date.now()
 else if(cfg.auto&&hiddenAt&&Date.now()-hiddenAt>300000&&!dlg.open)refresh()
 else wake()
})
function refresh(){
 if(current&&store.qLast)history.replaceState(null,'','#'+store.qLast)
 location.reload()
}
$('#reload').onclick=refresh
$('#defaults').onclick=()=>{Object.assign(cfg,defaults);until=0;clearTimeout(timer);wake();$('#awake').value='0';apply();tell('글꼴과 읽기 설정을 복원했어요.')}
$('#save').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,cfg,marks,last:store.qLast||null})],{type:'application/json'}))
 a.download='quran-reader-'+new Date().toISOString().slice(0,10)+'.json';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
$('#load').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 e.target.value=''
 try{
  if(f.size>1000000)throw Error()
  const data=JSON.parse(await f.text())
  const ref=x=>typeof x==='string'&&index.some(r=>r.n+':'+r.v===x)
  if(data.cfg&&data.cfg.nameFace===undefined)data.cfg.nameFace=data.cfg.gothic?'bg':'italic'
  if(data.version!==1||!Array.isArray(data.marks)||data.marks.length>index.length||!data.marks.every(x=>typeof x==='string'&&x.startsWith('quran:')&&ref(x.slice(6)))||(data.last&&!ref(data.last))||!Object.keys(defaults).every(k=>valid(k,data.cfg[k])))throw Error()
  if(!confirm('북마크는 합치고 읽기 설정과 마지막 위치는 백업 내용으로 바꿀까요?'))return
  for(const k of Object.keys(defaults))cfg[k]=data.cfg[k]
  marks=[...new Set([...marks,...data.marks])];store.qBookmarks=JSON.stringify(marks)
  if(data.last)store.qLast=data.last
  apply();dlg.close();go()
 }catch{tell('꾸란 앱에서 내보낸 백업 파일을 선택해 주세요.')}
}
const header=$('header')

$('#glass').onclick=()=>{header.classList.add('searching');find.focus()}
find.onblur=()=>{if(!find.value)header.classList.remove('searching')}
document.addEventListener('keydown',e=>{
 if(e.target.matches('sup')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.click()}
})
const rubyPattern=/<em><ruby>([^<>]+)<rt>([^<>]+)<\/rt><\/ruby><\/em>/g
function plain(t){return t.replace(rubyPattern,'$1($2)').replaceAll('*','')}
function format(t){return esc(t).replace(/&lt;em&gt;&lt;ruby&gt;([^<>]+?)&lt;rt&gt;([^<>]+?)&lt;\/rt&gt;&lt;\/ruby&gt;&lt;\/em&gt;/g,'<em><ruby>$1<rt style="font:normal 0.55em/1.1 var(--face);color:var(--dim)">$2</rt></ruby></em>').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>').replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noreferrer">$1</a>')}
function inline(t,b){
 return t.split(/(\[\^[^\]]+\]|\^\[[^\]]+\])/).map((s,i)=>{
 if(!(i%2))return format(s)
 let k=s.slice(2,-1),id=notes.push(s.startsWith('^')?k:b.notes[k]||k)
 return '<sup role="button" aria-label="주석 '+id+'" tabindex="0" data-note="'+id+'">'+(s.startsWith('^')?'※':esc(k))+'</sup>'
 }).join('')
}
let index=[]
function buildIndex(){
 index=[]
books.forEach((b,i)=>{
 let row
 for(const [,v,t] of b.rows){
 if(v){row={n:i+1,v,t:''};index.push(row)}
 if(row&&!t.startsWith('#'))row.t+=plain(t).replace(/\[\^.*?\]|\^\[.*?\]|\*/g,'')+' '
 }})
}
buildIndex()
apply()
$('#clear').onclick=()=>{
 buildIndex()
 tell('검색 캐시를 비우고 '+index.length+'절을 다시 색인했어요. 북마크와 읽기 설정은 그대로예요.')
}
function go(dest=''){
 find.value='';header.classList.remove('searching');find.blur()
 if(location.hash.slice(1)===dest)render();else location.hash=dest
}
$('#home').onclick=()=>go()
$('#marks').onclick=()=>go('marks')
function results(rows,msg){
 main.innerHTML=rows.map(({n,v,t})=>'<button class="result" data-go="'+n+':'+v+'"><small>'+n+'장 '+esc(books[n-1].name)+' · '+v+'절</small>'+esc(t)+'</button>').join('')||'<p>'+msg+'</p>'
}
const counts=books.map(b=>b.rows.filter(r=>r[1]).length)
const arabic=b=>esc(b.title.match(/[(]([^)]+)[)]/)?.[1]||'')
let verses=[],current=0,frame
function remember(){
 if(!current||!verses.length)return
 let pos=0
 for(let i=1;i<verses.length&&verses[i].getBoundingClientRect().top<=125;i++)pos=i
 
 const val=current+':'+(pos+1)
 if(store.qLast!==val)store.qLast=val
 $('#progress').style.width=((pos+1)/verses.length*100)+'%'
}
let lastY=0,distance=0
function trackScroll(){
 remember()
 const y=Math.max(0,scrollY),delta=y-lastY
 lastY=y
 if(!current)return
 const tools=$('#readingTools')
 if(y<40||y+innerHeight>=document.documentElement.scrollHeight-3){
  distance=0;tools.classList.remove('tucked');return
 }
 if(delta*distance<0)distance=0
 distance+=delta
 if(distance>=28||distance<=-10){
  tools.classList.toggle('tucked',distance>0)
  distance=0
 }
}
addEventListener('scroll',()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(trackScroll)},{passive:true})
function lines(b,n,dual){
 // 1·9장이 아닌 장의 첫머리 바스말라는 절 번호가 없다. Tanzil 원문은 이를 1절 앞에 붙여 두므로 대조 화면에서만 나누어 보인다.
 let html='',opened=false,active=0,opening=false
 const first=dual?original[n-1][0].split(' '):[]
 function closeLine(){if(opened)html+='</div>';opened=false}
 function closePair(){
  if(!active)return
  const label=active==='opening'?'':'<small dir="ltr">'+n+':'+active+'</small>'
  const text=active==='opening'?first.slice(0,4).join(' '):active===1&&opening?first.slice(4).join(' '):original[n-1][active-1]
  html+='</div><div class="arabic" dir="rtl" lang="ar">'+label+esc(text)+'</div></div>'
  active=0
 }
 for(const [d,a,t] of b.rows){
  if(d>=0||dual&&a)closeLine()
  if(dual&&(a||t.startsWith('#'))){
   closePair()
   if(a){active=a;html+='<div class="pair"><div class="ko">'}
  }
  if(dual&&!a&&!active&&!opening&&t&&!t.startsWith('#')){
   closeLine();opening=true;active='opening';html+='<div class="pair"><div class="ko">'
  }
  if(!opened){
   html+='<div class="'+(d>=2?'poem':'line')+'" style="'+(d===1?'text-indent:1em':'padding-left:'+Math.max(d,0)+'em')+'">'
   opened=true
  }
  if(a)html+='<button id="v'+a+'" data-mark="quran:'+n+':'+a+'" class="verse '+(marks.includes('quran:'+n+':'+a)?'saved':'')+'" title="북마크 전환">'+a+'</button> '
  html+=t.startsWith('#')?'<h3>'+inline(t.replace(/^#+ */,''),b)+'</h3>':inline(t,b)||'<br>'
 }
 closeLine();closePair()
 if(dual)html+='<details class="credit"><summary>아랍어 원문 · Tanzil Project · Uthmani 1.1</summary><a href="https://tanzil.net/" target="_blank" rel="noreferrer">Tanzil Project</a><pre>'+esc(tanzilNotice)+'</pre></details>'
 return html
}
const available=typeof original!=='undefined'
let dual=available&&store.qParallel==='true'
function syncTools(){
 $('#toggleNotes').setAttribute('aria-pressed',cfg.showNotes)
 $('#parallel').setAttribute('aria-pressed',dual)
 $('#parallel').disabled=!available
 if(!available)$('#parallel').title='Update.command를 실행해 원문을 추가하세요'
}
function keepPosition(fn){
 const v=verses.find(x=>x.getBoundingClientRect().top>=60)||verses.at(-1)
 const top=v?.getBoundingClientRect().top
 fn()
 if(v&&top<innerHeight){
  const el=document.getElementById(v.id)
  if(el)scrollBy(0,el.getBoundingClientRect().top-top)
 }
}
$('#toggleNotes').onclick=()=>keepPosition(()=>{cfg.showNotes=!cfg.showNotes;apply();syncTools()})
$('#parallel').onclick=()=>{
 if(!available)return
 dual=!dual;store.qParallel=dual
 keepPosition(()=>render(true))
}
function introPage(){
 $('h1').textContent='서론'
 if(typeof intro==='undefined'){main.innerHTML='<p>Update.command를 실행하면 서론이 추가돼요.</p>';return}
 const md=t=>inline(t,intro).replace(/\[\[S(\d{3}) ([^\]]+)\]\]/g,(_,id,name)=>'<a href="#'+Number(id)+'">'+name+'</a>').replace(/==(.+?)==/g,'<mark>$1</mark>')
 let html='<article class="intro">',list='',table=false
 const close=()=>{if(list)html+='</'+list+'>';if(table)html+='</tbody></table></div>';list='';table=false}
 for(const raw of intro.body.split('\n')){
  const t=raw.trim()
  if(t.startsWith('|')){
   const cells=t.slice(1,-1).split('|').map(c=>c.trim())
   if(cells.every(c=>/^:?-+:?$/.test(c)))continue
   const tag=table?'td':'th'
   if(!table)html+='<div class="scrollTable" tabindex="0"><table><thead>'
   html+='<tr>'+cells.map(c=>'<'+tag+'>'+md(c)+'</'+tag+'>').join('')+'</tr>'
   if(!table)html+='</thead><tbody>'
   table=true;continue
  }
  const item=t.match(/^(-|\d+\.) (.*)/)
  if(item){
   const kind=item[1]==='-'?'ul':'ol'
   if(list!==kind){close();list=kind;html+='<'+kind+'>'}
   html+='<li>'+md(item[2])+'</li>';continue
  }
  close()
  if(!t||t==='---')continue
  const heading=t.match(/^(#{3,5}) (.*)/)
  const tag=heading?'h'+(heading[1].length-1):'p'
  html+='<'+tag+'>'+md(heading?heading[2]:t)+'</'+tag+'>'
 }
 close()
 main.innerHTML=html+'</article><footer><button data-go="">목차</button><button data-go="1">1장 개경 ›</button></footer>'
}
function render(preserve=false){
 current=0;verses=[];$('#progress').style.width='0'

 nav.innerHTML='';notes=[];if(preserve!==true)scrollTo(0,0)
 $('#readingTools').hidden=true;$('#readingTools').classList.remove('tucked');distance=0;lastY=scrollY
 let hash=location.hash.slice(1),[n,v]=hash.split(':').map(Number),b=books[n-1],q=find.value.trim().normalize('NFC')
 $('#home').className=!hash?'active':''
 $('#marks').className=hash==='marks'?'active':''
 $('h1').textContent=q?'검색':b?n+'장 '+b.name:hash==='marks'?'북마크':'꾸란 새번역'
 if(q)return results(index.filter(r=>q===r.n+':'+r.v||r.t.includes(q)||(!/^\d+$/.test(q)&&books[r.n-1].title.includes(q)&&r.v===1)||q===String(r.n)&&r.v===1),'검색 결과가 없어요.')
 if(hash==='intro')return introPage()
 if(hash==='marks')return results(index.filter(r=>marks.includes('quran:'+r.n+':'+r.v)),'본문의 절 번호를 누르면 여기에 저장돼요.')
 if(!b){
 const [last,verse]=(store.qLast||'1:1').split(':').map(Number)
 const resume='<button class="resume" data-go="'+last+':'+verse+'"><img alt="" src="icon.png"><span><small>'+(store.qLast?'이어 읽기':'첫 장 읽기')+'</small><b>'+last+'장 '+esc(books[last-1].name)+' · '+verse+'절</b></span><i aria-hidden="true">›</i></button>'
 main.innerHTML=resume+'<button class="introLink" data-go="intro"><strong>서론</strong><span>번역 원칙과 작업의 기록</span><b>›</b></button><div id="tools"><h2>수라 <small>114장</small></h2><button id="sort">'+(tab?'이름순':'장 순서')+' ⇅</button></div><div class="grid">'+books.map((x,i)=>({x,i})).sort((a,b)=>tab?a.x.name.localeCompare(b.x.name,'ko'):a.i-b.i).map(({x,i})=>'<button data-go="'+(i+1)+'"><small>'+(i+1)+'</small><div><strong>'+esc(x.name)+'</strong><span>'+counts[i]+'절</span></div><b lang="ar" dir="rtl">'+arabic(x)+'</b></button>').join('')+'</div>';return}

 $('#readingTools').hidden=false;syncTools()
 let html='<article class="'+(dual?'parallel':'single')+'"><h2><b lang="ar" dir="rtl">'+arabic(b)+'</b>'+esc(b.name)+'<small>'+esc(b.title.split('(')[0])+' · '+counts[n-1]+'절</small></h2>'
 html+=lines(b,n,dual)
 main.innerHTML=html+'</article><footer>'+(n>1?'<button data-go="'+(n-1)+'">‹ 이전 장</button>':'<button data-go="intro">‹ 서론</button>')+'<button data-go="">목차</button>'+(n<114?'<button data-go="'+(n+1)+'">다음 장 ›</button>':'')+'</footer>'
 current=n;verses=[...main.querySelectorAll('.verse')]
 verses.forEach(el=>el.setAttribute('aria-pressed',el.classList.contains('saved')))
 const target=$('#v'+v)
 if(target&&preserve!==true){target.classList.add('hit');target.scrollIntoView();document.fonts.ready.then(()=>{if(target.isConnected){target.scrollIntoView();lastY=scrollY;distance=0;$("#readingTools").classList.remove("tucked");remember()}})}
 remember()
}
document.onclick=e=>{
 let el=e.target.closest('button,sup');if(!el)return
 let d=el.dataset
 if('go'in d)go(d.go)
 if(el.id==='sort'){tab=1-tab;render()}
 if(d.note)modal(Number(d.note))
 if(d.mark){marks=marks.filter(x=>x!==d.mark);if(el.classList.toggle('saved'))marks.push(d.mark);el.setAttribute('aria-pressed',el.classList.contains('saved'));store.qBookmarks=JSON.stringify(marks)}
}
find.oninput=render
find.onkeydown=e=>{if(e.key==='Escape'){find.value='';header.classList.remove('searching');find.blur();render();return}if(e.key==='Enter')$('.result')?.click()}
window.onhashchange=()=>{find.value='';render()}
render()
