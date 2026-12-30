const $=s=>document.querySelector(s),main=$('main'),nav=$('nav'),find=$('#find'),dlg=$('dialog'),store=localStorage
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let marks=JSON.parse(store.qBookmarks||'[]'),notes=[]
const defaults={theme:'auto',paper:0,color:0,face:'bm',size:19,lh:1.6,nameFace:'bg',showNotes:true,showRuby:true,showHead:true,showNums:true,showBasmala:false,flow:'page',auto:false,debug:false}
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
 const choices={theme:Object.keys(modes),paper:papers.map((_,i)=>i),color:colors.map((_,i)=>i),face:faces,nameFace:['italic',...faces],flow:['page','scroll']}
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
for(const [k,label] of [['showBasmala','장 첫머리 바스말라'],['showNums','절 번호'],['showRuby','이름 위 병기'],['showHead','소제목']]){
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
 $('#flow').value=cfg.flow
 const flowing=cfg.flow==='scroll',turned=root.classList.contains('flowing')!==flowing
 root.classList.toggle('flowing',flowing)
 $('#toggleNotes').setAttribute('aria-pressed',cfg.showNotes)
 for(const k of ['Notes','Ruby','Head','Nums','Basmala'])root.classList.toggle('hide'+k,!cfg['show'+k])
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
 $('#diag').textContent=cfg.debug?'로컬 읽기 · '+index.length+'절 · '+notes.length+'개 주석(펼친 장) · '+marks.length+'개 북마크 · '+(navigator.wakeLock?'화면 유지 지원':'화면 유지 미지원'):''
 if(turned&&main.querySelector('.surah'))rebuild()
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
// 새 글꼴을 다 받은 뒤에 바꾼다. 받는 동안 글자가 사라지거나 두 번 흔들리지 않는다.
const faceReady=name=>!['bm','bg','nm','ns','pr'].includes(name)||[...document.fonts].some(f=>f.family.replace(/["']/g,'')===name&&f.status==='loaded')
const loadFace=name=>document.fonts.load('19px '+name,'가').catch(()=>{}).then(()=>faceReady(name))
const waiting=new Set()
let noticeTimer
function notice(text,failed=false){
 const el=$('#fontNotice')
 el.lastElementChild.textContent=text
 el.classList.toggle('failed',failed)
 el.hidden=!text
 // 설정창보다 위에 보이도록 최상위 층에 띄운다.
 if(el.showPopover){if(el.matches(':popover-open'))el.hidePopover();if(text)el.showPopover()}
}
function showWaiting(){
 clearTimeout(noticeTimer)
 const names=[...waiting].map(f=>[...$('#face').options].find(o=>o.value===f).text)
 // 금방 끝나는 글꼴은 안내가 깜빡이지 않게 조금 기다렸다가 알린다.
 if(names.length)noticeTimer=setTimeout(()=>notice(names.join(', ')+' 글꼴을 불러오는 중이에요…'),$('#fontNotice').hidden?300:0)
 else notice('')
}
async function useFace(name){
 if(faceReady(name))return true
 waiting.add(name);showWaiting()
 const ok=await loadFace(name)
 waiting.delete(name);showWaiting()
 if(!ok){
  notice('글꼴을 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.',true)
  noticeTimer=setTimeout(showWaiting,5000)
 }
 return ok
}
let faceTurn=0
$('section').onchange=async e=>{
 const el=e.target
 if(!Object.hasOwn(defaults,el.id))return
 const value=el.type==='checkbox'?el.checked:el.value
 if(el.id==='face'||el.id==='nameFace'){
  const turn=++faceTurn
  const ok=value==='italic'||await useFace(value)
  if(turn!==faceTurn)return
  if(!ok)return apply()
 }
 cfg[el.id]=value;apply()
}
const wide=matchMedia('(min-width:1000px)')
wide.onchange=()=>{if(dlg.open){dlg.close();showPanel()}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dlg.open&&!dlg.matches(':modal'))dlg.close()})
function showPanel(){
 closeNote();closePicker()
 if(wide.matches)dlg.show();else dlg.showModal()
 dlg.scrollTop=0
}
$('#settings').onclick=()=>keepPosition(()=>{if(dlg.open)dlg.close();else{tell('');apply();showPanel();for(const f of ['nm','ns','pr'])loadFace(f)}})
$('#close').onclick=()=>keepPosition(()=>dlg.close())
dlg.addEventListener('click',e=>{
 if(e.target!==dlg)return
 const r=dlg.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()
})
// 주석은 나무위키처럼 연다. 마우스는 올리면 말풍선, 누르면 아래 목록으로 간다.
// 손가락은 누르면 넓은 화면에서 말풍선, 좁은 화면에서 아래쪽 시트가 뜬다.
const card=$('#noteCard'),compact=matchMedia('(max-width:550px)')
let openSup=null,pointer='mouse',hoverTimer,closedAt=0,away=false,left=null
function closeNote(){
 clearTimeout(hoverTimer)
 if(!openSup)return
 const back=card.contains(document.activeElement)&&openSup
 openSup.classList.remove('open');openSup=null
 card.hidden=true;card.style.cssText=''
 if(back)back.focus({preventScroll:true})
}
function openNote(sup,hover=false){
 clearTimeout(hoverTimer)
 if(sup===openSup)return
 closeNote()
 const {k,t}=notes[sup.dataset.note-1],sheet=!hover&&compact.matches
 openSup=sup;sup.classList.add('open')
 card.className=sheet?'sheet':'bubble'
 card.classList.toggle('hover',hover)
 card.setAttribute('aria-label','주석 '+k)
 card.querySelector('strong').textContent='주석 '+k
 card.querySelector('.note').innerHTML=format(t.trim())
 card.hidden=false
 card.querySelector('.note').scrollTop=0
 if(!sheet){
  const r=sup.getBoundingClientRect(),room=document.documentElement.clientWidth,w=card.offsetWidth,mid=r.left+r.width/2
  const above=r.top-header.offsetHeight-20,below=innerHeight-r.bottom-20
  const up=above>=Math.min(card.offsetHeight,240)||above>=below
  card.style.maxHeight=Math.max(120,Math.min(up?above:below,innerHeight*.55))+'px'
  const x=Math.max(12,Math.min(mid-w/2,room-w-12))
  card.style.left=x+scrollX+'px'
  card.style.top=scrollY+(up?r.top-card.offsetHeight-10:r.bottom+10)+'px'
  card.style.setProperty('--tip',Math.max(20,Math.min(mid-x,w-20))+'px')
  card.classList.toggle('down',!up)
 }else{
  // 누른 주석이 시트에 가리면 보이는 데까지 본문을 올린다.
  const hidden=sup.getBoundingClientRect().bottom+24-(innerHeight-card.offsetHeight)
  if(hidden>0)scrollBy({top:hidden,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})
 }
 if(!hover)card.focus({preventScroll:true})
}
function flash(el){
 for(const x of document.querySelectorAll('.flash'))x.classList.remove('flash')
 el.classList.add('flash');el.scrollIntoView({block:'center'});el.focus({preventScroll:true})
 takeAnchor()
}
function toList(sup){
 const {k}=notes[sup.dataset.note-1]
 closeNote()
 if(!away)left={id:Number(sup.dataset.note),top:sup.getBoundingClientRect().top}
 away=true
 const list=(sup.closest('.surah')||main).querySelector('.notes')
 list.open=true
 flash([...list.querySelectorAll('li')].find(li=>li.dataset.k===k))
}
function toText(id){
 flash(main.querySelector('sup[data-note="'+id+'"]'))
 // 떠난 주석으로 돌아가면 화면도 떠날 때의 자리로 되돌린다.
 if(away&&left.id===id)scrollBy(0,main.querySelector('sup[data-note="'+id+'"]').getBoundingClientRect().top-left.top)
 away=false;takeAnchor()
}
// 같은 주석을 여러 번 부르면 목록에는 한 번만 적고 돌아갈 곳을 모두 단다.
function noteList(credit='',base=0,open=false){
 const items=new Map()
 notes.forEach(({k,t},i)=>i<base?0:items.has(k)?items.get(k).ids.push(i+1):items.set(k,{t,ids:[i+1]}))
 if(!items.size)return ''
 return '<details class="notes"'+(open?' open':'')+'><summary>주석 <small>'+items.size+'개</small></summary><ol>'+[...items].map(([k,{t,ids}])=>'<li tabindex="-1" data-k="'+esc(k)+'"><span>'+ids.map((id,i)=>{
  const label=k+(ids.length>1?'.'+(i+1):'')
  return '<button data-back="'+id+'" aria-label="주석 '+esc(label)+' 본문으로 돌아가기">'+esc(label)+'</button>'
 }).join('')+'</span><div class="note">'+format(t.trim())+'</div></li>').join('')+'</ol>'+(credit?'<p class="source">'+format(credit)+'</p>':'')+'</details>'
}
main.addEventListener('pointerover',e=>{
 const sup=e.target.closest('sup')
 if(e.pointerType!=='mouse'||!sup)return
 clearTimeout(hoverTimer)
 if(sup!==openSup)hoverTimer=setTimeout(()=>openNote(sup,true),120)
})
main.addEventListener('pointerout',e=>{if(e.pointerType==='mouse'&&e.target.closest('sup'))leave()})
card.addEventListener('pointerenter',()=>clearTimeout(hoverTimer))
card.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')leave()})
function leave(){clearTimeout(hoverTimer);if(!openSup||card.classList.contains('hover'))hoverTimer=setTimeout(closeNote,250)}
// iOS는 빈 곳을 눌러도 click을 보내지 않으므로 손을 뗀 자리로 바깥 누르기를 알아낸다.
let downAt=null
document.addEventListener('pointerdown',e=>{pointer=e.pointerType;downAt=[e.clientX,e.clientY]},true)
document.addEventListener('pointercancel',()=>{downAt=null},true)
document.addEventListener('pointerup',e=>{
 if(!openSup||!downAt||Math.hypot(e.clientX-downAt[0],e.clientY-downAt[1])>10||e.target.closest('sup,#noteCard'))return
 closedAt=e.timeStamp;closeNote()
},true)
document.addEventListener('keydown',e=>{pointer='key';if(e.key==='Escape')closeNote()},true)
addEventListener('resize',()=>{if(openSup&&!card.classList.contains('sheet'))closeNote()})
$('#toNotes').onclick=()=>toList(openSup)
// 시트는 아래로 끌어서 닫을 수 있다.
let dragY=null
const grab=card.querySelector('.grab')
grab.onpointerdown=e=>{if(card.classList.contains('sheet')&&!e.target.closest('button')){dragY=e.clientY;grab.setPointerCapture(e.pointerId)}}
grab.onpointermove=e=>{if(dragY!==null)card.style.transform='translateY('+Math.max(0,e.clientY-dragY)+'px)'}
grab.onpointerup=grab.onpointercancel=e=>{
 if(dragY===null)return
 const far=e.clientY-dragY>60;dragY=null
 card.style.transform='';if(far&&e.type==='pointerup')closeNote()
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
 sessionStorage.qRefresh='1'
 location.reload()
}
$('#reload').onclick=refresh
$('#defaults').onclick=()=>{Object.assign(cfg,defaults);until=0;clearTimeout(timer);wake();$('#awake').value='0';apply();tell('글꼴과 읽기 설정을 복원했어요.')}
// 다른 앱과 저장소를 함께 쓰는 주소에 올리므로 이 앱이 쓴 값만 지운다.
const kept=['qLast','qBookmarks','qPlaces','qRead','qView','qSort','qParallel','qWelcome','qrEdition2',...Object.keys(defaults).map(k=>'qr'+k)]
$('#reset').onclick=e=>{
 // 설정 창이 이 누름을 받아 지운 설정을 다시 적지 않게 한다.
 e.stopPropagation()
 if(!confirm('북마크, 읽던 자리, 설정을 모두 지우고 앱을 처음 연 상태로 돌릴까요? 되돌릴 수 없으니 남겨 두려면 먼저 백업해 주세요.'))return
 current=0
 for(const k of kept)store.removeItem(k)
 history.replaceState(null,'',location.pathname+location.search)
 location.reload()
}
$('#save').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,cfg,marks,last:store.qLast||null,places})],{type:'application/json'}))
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
  data.cfg={...defaults,...data.cfg}
  if(data.version!==1||!Array.isArray(data.marks)||data.marks.length>index.length||!data.marks.every(x=>typeof x==='string'&&x.startsWith('quran:')&&ref(x.slice(6)))||(data.last&&!ref(data.last))||!Object.keys(defaults).every(k=>valid(k,data.cfg[k])))throw Error()
  if(!confirm('북마크는 합치고 읽기 설정과 마지막 위치는 백업 내용으로 바꿀까요?'))return
  for(const k of Object.keys(defaults))cfg[k]=data.cfg[k]
  marks=[...new Set([...marks,...data.marks])];store.qBookmarks=JSON.stringify(marks)
  if(data.last)store.qLast=data.last
  mergePlaces(data)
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
function format(t){return esc(t).replace(/\*\*\*([^*]+)\*\*\*/g,'<strong><em>$1</em></strong>').replace(/&lt;em&gt;&lt;ruby&gt;([^<>]+?)&lt;rt&gt;([^<>]+?)&lt;\/rt&gt;&lt;\/ruby&gt;&lt;\/em&gt;/g,'<em><ruby>$1<rt style="font:normal 0.55em/1.1 var(--face);color:var(--dim)">$2</rt></ruby></em>').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>').replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noreferrer">$1</a>')}
function inline(t,b){
 return t.split(/(\[\^[^\]]+\]|\^\[[^\]]+\])/).map((s,i)=>{
 if(!(i%2))return format(s)
 // 문장 안에 바로 적은 주석(^[…])은 번호가 없어 ※에 차례를 붙여 구별한다.
 const k=s.slice(2,-1),own=s.startsWith('^')
 const id=notes.push({k:own?'※'+(notes.slice(noteBase).filter(x=>x.k.startsWith('※')).length+1):k,t:own?k:b.notes[k]||k})
 return '<sup role="button" aria-label="주석 '+(own?notes[id-1].k:esc(k))+'" tabindex="0" data-note="'+id+'">'+(own?'※':esc(k))+'</sup>'
 }).join('')
}
let noteBase=0,index=[]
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
let searchFrom=0,scoped=false
function results(rows,msg,q=''){
 let head=''
 if(q&&searchFrom){
  const here=rows.filter(r=>r.n===searchFrom)
  head='<div class="segments" id="scope" role="group" aria-label="찾을 범위">'+[['','전체',rows],['1',searchFrom+'장 '+books[searchFrom-1].name,here]].map(([k,label,list])=>'<button data-scope="'+k+'" aria-pressed="'+(scoped===!!k)+'">'+esc(label)+' '+list.length+'</button>').join('')+'</div>'
  if(scoped)rows=here
 }
 main.innerHTML=head+(rows.map(({n,v,t})=>'<button class="result" data-go="'+n+':'+v+'"><small>'+n+'장 '+esc(books[n-1].name)+' · '+v+'절</small>'+esc(t)+'</button>').join('')||'<p>'+msg+'</p>')
}
const counts=books.map(b=>b.rows.filter(r=>r[1]).length)
const arabic=b=>esc(b.title.match(/[(]([^)]+)[)]/)?.[1]||'')
// 주즈가 시작하는 절. 하프스 전승(마디나본)의 구분으로 quran.com과 같다.
const juz='1:1,2:142,2:253,3:93,4:24,4:148,5:82,6:111,7:88,8:41,9:93,11:6,12:53,15:1,17:1,18:75,21:1,23:1,25:21,27:56,29:46,33:31,36:28,39:32,41:47,46:1,51:31,58:1,67:1,78:1'.split(',').map(x=>x.split(':').map(Number))
const juzOf=(n,v)=>juz.findLastIndex(([a,b])=>a<n||a===n&&b<=v)+1
function juzParts(j){
 const [n,v]=juz[j-1],[endN,endV]=juz[j]||[115,1],parts=[]
 for(let c=n;c<=Math.min(endN,114);c++){
  const from=c===n?v:1,to=c===endN?endV-1:counts[c-1]
  if(to>=from)parts.push([c,from,to])
 }
 return parts
}
const views={surah:'수라(장)',verse:'장절',juz:'주즈'}
let view=Object.hasOwn(views,store.qView)?store.qView:'surah',picked=0
function setTitle(text){$('#title span').textContent=text;$('#where').textContent=''}
// 읽던 자리 {장:[절,때]}
const saved=k=>{try{const x=JSON.parse(store[k]||'{}');return x&&typeof x==='object'?x:{}}catch{return {}}}
let places=saved('qPlaces')
function mergePlaces(data){
 for(let n=1;n<=114;n++){
  const place=data.places?.[n]
  if(Array.isArray(place)&&place[0]>=1&&place[0]<=counts[n-1]&&!(places[n]?.[1]>place[1]))places[n]=[Number(place[0]),Number(place[1])||0]
 }
 store.qPlaces=JSON.stringify(places)
}
let verses=[],current=0,frame,idle,shown='',anchor=null,tall=0
const sections=()=>[...main.querySelectorAll('.surah')]
const topOf=el=>el.getBoundingClientRect().top
// 보고 있던 줄을 기억했다가, 위쪽에 장이 붙거나 글꼴이 바뀌어도 그 자리에 붙들어 둔다.
function takeAnchor(){
 anchor=null;tall=main.offsetHeight
 if(!current)return
 const list=[...main.querySelectorAll('.surah h2'),...verses]
 const el=list.filter(x=>{const y=topOf(x);return y>=60&&y<innerHeight}).sort((a,b)=>topOf(a)-topOf(b))[0]||verses.findLast(x=>topOf(x)<60)||verses[0]
 if(el)anchor={id:el.id,top:topOf(el)}
}
function realign(){
 tall=main.offsetHeight
 const el=anchor&&document.getElementById(anchor.id)
 if(!el)return
 const shift=topOf(el)-anchor.top
 if(Math.abs(shift)>1){scrollBy({top:shift,behavior:'instant'});lastY=scrollY}
}
new ResizeObserver(realign).observe(main)
function enter(n){
 current=n;picked=0
 verses=[...main.querySelectorAll('.surah[data-n="'+n+'"] .verse')]
 setTitle(n+'장 '+books[n-1].name);syncChapters(n)
 if(parseInt(location.hash.slice(1))!==n)history.replaceState(null,'','#'+n)
 shown=location.hash
}
function remember(){
 // 주소가 이미 다른 화면으로 바뀌었으면 읽던 곳을 고쳐 적지 않는다.
 if(!current||location.hash!==shown)return
 // 주석 목록으로 건너간 동안에도 읽던 자리를 지킨다.
 if(away){
  const box=main.querySelector('sup[data-note="'+left.id+'"]')?.closest('.surah')?.querySelector('.notes').getBoundingClientRect()
  if(box&&box.top<innerHeight&&box.bottom>60)return
  away=false
 }
 const here=sections().findLast(x=>topOf(x)<=125)
 if(here&&Number(here.dataset.n)!==current)enter(Number(here.dataset.n))
 let pos=0
 for(let i=1;i<verses.length&&topOf(verses[i])<=125;i++)pos=i
 const val=current+':'+(pos+1)
 if(store.qLast!==val)store.qLast=val
 $('#progress').style.width=((pos+1)/verses.length*100)+'%'
 $('#where').textContent='주즈 '+juzOf(current,pos+1)+' · '+(pos+1)+'절'
}
// 2초 넘게 머문 자리만 적어, 스쳐 지나간 장은 읽던 수라에 넣지 않는다.
let rested=''
setInterval(()=>{
 if(!current||document.hidden||away||dlg.open||!picker.hidden||!welcome.hidden)return
 const spot=store.qLast,[n,v]=spot.split(':').map(Number)
 if(n===current&&spot===rested&&places[n]?.[0]!==v){places[n]=[v,Date.now()];store.qPlaces=JSON.stringify(places)}
 rested=spot
},2000)
let lastY=0,distance=0
function trackScroll(){
 // 글꼴이 막 바뀐 참이면 밀려난 자리를 기억하지 않고 먼저 되돌린다.
 if(main.offsetHeight!==tall)realign()
 remember();extendDown();takeAnchor()
 clearTimeout(idle);idle=setTimeout(extendUp,140)
 const y=Math.max(0,scrollY),delta=y-lastY
 lastY=y
 const tools=$('#readingTools')
 if(tools.hidden)return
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
 // 이 바스말라는 설정에서 켤 때만 보인다. 1장 1절과 27장 30절은 본문이라 늘 보인다.
 let html='',opened=false,active=0,opening=false,begun=false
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
   closeLine();opening=true;active='opening';html+='<div class="pair basmala"><div class="ko">'
  }
  if(a)begun=true
  const fresh=!opened
  if(!opened){
   html+='<div class="'+(d>=2?'poem':'line')+(begun||t.startsWith('#')?'':' basmala')+'" style="'+(d===1?'text-indent:1em':'padding-left:'+Math.max(d,0)+'em')+'">'
   opened=true
  }
  if(a){
   // 운문에서 줄 첫머리에 오는 절 번호는 맨 왼쪽에 내어 달아 글줄을 가지런히 한다.
   const keep=marks.includes('quran:'+n+':'+a),hang=fresh&&d>=2
   html+='<button id="v'+n+'-'+a+'" data-mark="quran:'+n+':'+a+'" class="verse'+(keep?' saved':'')+(hang?' hang':'')+'" aria-pressed="'+keep+'" title="북마크 전환">'+a+'</button>'+(hang?'':'<span class="gap"> </span>')
  }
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
function keepPosition(fn){takeAnchor();fn();realign()}
$('#toggleNotes').onclick=()=>keepPosition(()=>{cfg.showNotes=!cfg.showNotes;apply();syncTools()})
$('#parallel').onclick=()=>{
 if(!available)return
 dual=!dual;store.qParallel=dual
 rebuild()
}
// 0은 서론이다. 앞뒤 장 단추는 본문 어디서나 닿도록 아래 도구 막대 양 끝에 둔다.
function syncChapters(n){
 const tools=$('#readingTools')
 tools.hidden=false;tools.classList.toggle('intro',!n)
 for(const [id,to,word] of [['prevChapter',n-1,'이전 장'],['nextChapter',n+1,'다음 장']]){
  const el=$('#'+id),ok=to>=0&&to<=114
  el.disabled=!ok
  el.dataset.go=ok?to||'intro':''
  el.title=ok?(to?word+' · '+to+'장 '+books[to-1].name:'서론'):''
  el.setAttribute('aria-label',el.title||word+' 없음')
 }
}
document.addEventListener('keydown',e=>{
 const id={ArrowLeft:'prevChapter',ArrowRight:'nextChapter'}[e.key]
 if(!id||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||dlg.open||!picker.hidden||!welcome.hidden||$('#readingTools').hidden||e.target.closest('input,select,textarea,.scrollTable'))return
 e.preventDefault();$('#'+id).click()
})
function introPage(){
 setTitle('서론')
 if(typeof intro==='undefined'){main.innerHTML='<p>Update.command를 실행하면 서론이 추가돼요.</p>';return}
 const md=t=>inline(t,intro).replace(/\[\[S(\d{3}) ([^\]]+)\]\]/g,(_,id,name)=>'<a href="#'+Number(id)+'">'+name+'</a>').replace(/==(.+?)==/g,'<mark>$1</mark>')
 let html='<article class="intro">',list='',table=false
 const close=()=>{if(list)html+='</'+list+'>';if(table)html+='</tbody></table></div></div>';list='';table=false}
 for(const raw of intro.body.split('\n')){
  const t=raw.trim()
  if(t.startsWith('|')){
   const cells=t.slice(1,-1).split('|').map(c=>c.trim())
   if(cells.every(c=>/^:?-+:?$/.test(c)))continue
   const tag=table?'td':'th'
   if(!table)html+='<div class="field tableBox"><div class="scrollTable" tabindex="0"><table><thead>'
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
 main.innerHTML=html+'</article><footer><button data-go="">목차</button><button data-go="1">1장 개경 ›</button></footer>'+noteList('',0,true)
 syncChapters(0)
}
const sorts={
 number:['장 순서',(a,b)=>a.i-b.i],
 revealed:['계시 순서',(a,b)=>a.x.order-b.x.order],
 name:['가나다순',(a,b)=>a.x.name.localeCompare(b.x.name,'ko')]
}
let sort=Object.hasOwn(sorts,store.qSort)?store.qSort:'number'
function surahView(){
 const options=Object.entries(sorts).map(([k,[label]])=>'<option value="'+k+'"'+(k===sort?' selected':'')+'>'+label+'</option>').join('')
 const about=sort==='revealed'?'<p class="orderNote">각 장의 첫 절이 내려온 때를 기준으로 한 전통적인 순서예요. 자료에 따라 조금씩 달라요.</p>':''
 return '<div id="tools"><h2>수라 <small>114장</small></h2><select id="sort" aria-label="정렬 순서">'+options+'</select></div><div class="grid">'+books.map((x,i)=>({x,i})).sort(sorts[sort][1]).map(({x,i})=>'<button data-go="'+(i+1)+'"><small>'+(i+1)+'</small><div><strong>'+esc(x.name)+'</strong><span>'+counts[i]+'절'+(sort==='revealed'?' · '+x.order+'번째 계시':'')+'</span></div><b lang="ar" dir="rtl">'+arabic(x)+'</b></button>').join('')+'</div>'+about
}
function verseView(last,verse){
 const n=picked||last
 return '<span class="field pickBox"><select class="pick" aria-label="수라 고르기">'+books.map((x,i)=>'<option value="'+(i+1)+'"'+(i+1===n?' selected':'')+'>'+(i+1)+'장 '+esc(x.name)+' · '+counts[i]+'절</option>').join('')+'</select></span><div class="numbers">'+Array.from({length:counts[n-1]},(_,i)=>{
  const v=i+1,state=(marks.includes('quran:'+n+':'+v)?'saved ':'')+(n===last&&v===verse?'here':'')
  return '<button data-go="'+n+':'+v+'" class="'+state+'" aria-label="'+n+'장 '+v+'절">'+v+'</button>'
 }).join('')+'</div>'
}
function juzView(){
 return '<div class="juzList">'+juz.map((start,i)=>'<div class="juz"><h3><button data-go="'+start.join(':')+'">주즈 '+(i+1)+'<span>'+start.join(':')+'부터</span></button></h3>'+juzParts(i+1).map(([n,from,to])=>'<button data-go="'+n+':'+from+'"><small>'+n+'</small>'+esc(books[n-1].name)+'<span>'+from+(to>from?'–'+to:'')+'절</span></button>').join('')+'</div>').join('')+'</div>'
}
function recentView(last){
 const list=Object.entries(places).map(([n,[v,at]])=>({n:Number(n),v,at})).filter(x=>x.n!==last&&x.v>1&&x.v<counts[x.n-1]).sort((a,b)=>b.at-a.at).slice(0,4)
 return list.length?'<h2 class="sub">읽던 수라</h2><div class="recent">'+list.map(({n,v})=>'<button data-go="'+n+':'+v+'"><strong>'+esc(books[n-1].name)+'</strong><span>'+n+'장 '+v+'절</span><i style="--p:'+Math.round(v/counts[n-1]*100)+'%"></i></button>').join('')+'</div>':''
}
// 제목을 누르면 읽던 화면 위에 작은 창으로 수라와 절을 고른다.
const picker=$('#picker')
let pickTab='surah',pickSurah=0
function closePicker(refocus=false){
 if(picker.hidden)return
 picker.hidden=true;$('#title').setAttribute('aria-expanded','false')
 if(refocus)$('#title').focus()
}
function openPicker(){
 closeNote()
 const [last,verse]=(store.qLast||'1:1').split(':').map(Number)
 if(picker.hidden)pickSurah=current||last
 const here=current||(location.hash==='#intro'?'intro':0),n=pickSurah,nowJuz=current?juzOf(last,verse):0
 const tabs='<div class="segments" role="group" aria-label="고를 것">'+Object.entries(views).map(([k,label])=>'<button data-pick="'+k+'" aria-pressed="'+(k===pickTab)+'">'+label+'</button>').join('')+'</div>'
 const order=pickTab==='surah'?'<select id="pickSort" aria-label="정렬 순서">'+Object.entries(sorts).map(([k,[label]])=>'<option value="'+k+'"'+(k===sort?' selected':'')+'>'+label+'</option>').join('')+'</select>'
  :pickTab==='verse'?'<select id="pickSurah" aria-label="수라 고르기">'+books.map((x,i)=>'<option value="'+(i+1)+'"'+(i+1===n?' selected':'')+'>'+(i+1)+'장 '+esc(x.name)+' · '+counts[i]+'절</option>').join('')+'</select>':''
 const body=pickTab==='surah'
  ?(sort==='number'?'<button data-go="intro" class="'+(here==='intro'?'here':'')+'"><small>·</small>서론</button>':'')+books.map((x,i)=>({x,i})).sort(sorts[sort][1]).map(({x,i})=>'<button data-go="'+(i+1)+'" class="'+(i+1===here?'here':'')+'"><small>'+(i+1)+'</small>'+esc(x.name)+'<span>'+(sort==='revealed'?x.order+'번째':counts[i]+'절')+'</span></button>').join('')
  :pickTab==='juz'?juz.map(([a,v],i)=>'<button data-go="'+a+':'+v+'" class="'+(i+1===nowJuz?'here':'')+'">주즈 '+(i+1)+'<span>'+a+'장 '+esc(books[a-1].name)+' '+v+'절부터</span></button>').join('')
  :'<div class="numbers">'+Array.from({length:counts[n-1]},(_,i)=>'<button data-go="'+n+':'+(i+1)+'" class="'+(marks.includes('quran:'+n+':'+(i+1))?'saved ':'')+(n===current&&i+1===verse?'here':'')+'" aria-label="'+n+'장 '+(i+1)+'절">'+(i+1)+'</button>').join('')+'</div>'
 picker.innerHTML='<div class="pickHead">'+tabs+order+'</div><div class="pickBody'+(pickTab==='verse'?'':' surah')+'">'+body+'</div>'
 picker.hidden=false;$('#title').setAttribute('aria-expanded','true')
 const box=$('#title').getBoundingClientRect(),room=document.documentElement.clientWidth
 picker.style.left=Math.max(12,Math.min(box.left+box.width/2-picker.offsetWidth/2,room-picker.offsetWidth-12))+'px'
 const choice=picker.querySelector('select')
 if(choice)choice.onchange=()=>{
  if(pickTab==='surah')sort=store.qSort=choice.value;else pickSurah=Number(choice.value)
  openPicker()
  if(pointer==='key')picker.querySelector('select').focus({preventScroll:true})
 }
 const el=picker.querySelector('.here')||picker.querySelector('[data-go]'),list=$('.pickBody')
 list.scrollTop=el.offsetTop-list.clientHeight/2+el.offsetHeight/2
 el.focus({preventScroll:true})
}
document.addEventListener('pointerup',e=>{
 if(picker.hidden||!downAt||Math.hypot(e.clientX-downAt[0],e.clientY-downAt[1])>10||e.target.closest('#picker,#title'))return
 closedAt=e.timeStamp;closePicker()
 // 창을 닫으려고 누른 자리에 있던 단추까지 눌리지 않게 한다.
 if(!e.target.closest('header')){
  const stop=x=>{x.stopPropagation();x.preventDefault()}
  addEventListener('click',stop,{capture:true,once:true});setTimeout(()=>removeEventListener('click',stop,true),400)
 }
},true)
document.addEventListener('keydown',e=>{if(e.key==='Escape')closePicker(true)})
addEventListener('resize',()=>closePicker())
function keepScroll(fn){const y=scrollY;fn();scrollTo(0,y)}
function surahPart(n){
 const b=books[n-1]
 noteBase=notes.length
 const flow=cfg.flow==='scroll',base=noteBase,body=lines(b,n,dual)
 return '<div class="surah" data-n="'+n+'"><article class="'+(dual?'parallel':'single')+'"><h2 id="s'+n+'"><b lang="ar" dir="rtl">'+arabic(b)+'</b>'+esc(b.name)+'<small>'+esc(b.title.split('(')[0])+' · '+counts[n-1]+'절</small></h2>'+body+'</article>'+(flow?'':'<footer>'+(n>1?'<button data-go="'+(n-1)+'">‹ 이전 장</button>':'<button data-go="intro">‹ 서론</button>')+'<button data-go="">목차</button>'+(n<114?'<button data-go="'+(n+1)+'">다음 장 ›</button>':'')+'</footer>')+noteList(b.credit,base,!flow)+'</div>'
}
// 스크롤 보기에서만 앞뒤 장을 잇는다. 다음 장은 끝에 닿기 전에 미리 붙인다. 앞 장은 스크롤이 멈춘 사이에 붙이고 보던 자리를 붙든다.
function extendDown(){
 if(!current||cfg.flow!=='scroll')return
 for(let last=sections().at(-1);last&&Number(last.dataset.n)<114&&last.getBoundingClientRect().bottom<innerHeight*3;last=sections().at(-1))last.insertAdjacentHTML('afterend',surahPart(Number(last.dataset.n)+1))
}
function extendUp(){
 if(!current||cfg.flow!=='scroll'||away||openSup||pressed)return
 for(let first=sections()[0];first&&Number(first.dataset.n)>1&&topOf(first)>-innerHeight*2;first=sections()[0])keepPosition(()=>first.insertAdjacentHTML('beforebegin',surahPart(Number(first.dataset.n)-1)))
 // 오래 이어 읽어도 무거워지지 않게 멀어진 장은 떼어 낸다.
 for(let all=sections();all.length>10&&all[0].getBoundingClientRect().bottom<-innerHeight*4;all=sections())keepPosition(()=>all[0].remove())
 for(let all=sections();all.length>10&&topOf(all.at(-1))>innerHeight*5;all=sections())all.at(-1).remove()
}
let pressed=false
addEventListener('touchstart',()=>{pressed=true},{passive:true})
for(const type of ['touchend','touchcancel'])addEventListener(type,e=>{pressed=e.touches.length>0;if(!pressed){clearTimeout(idle);idle=setTimeout(extendUp,140)}},{passive:true})
function rebuild(){
 closeNote();away=false
 const n=current,list=cfg.flow==='scroll'?sections().map(x=>Number(x.dataset.n)):[n]
 keepPosition(()=>{notes=[];main.innerHTML=list.map(surahPart).join('');enter(n);syncTools()})
 extendDown();extendUp();remember()
}
function render(){
 closeNote();closePicker();away=false
 const from=current
 clearTimeout(idle);anchor=null
 current=0;verses=[];$('#progress').style.width='0'

 nav.innerHTML='';notes=[];noteBase=0;scrollTo(0,0)
 $('#readingTools').hidden=true;$('#readingTools').classList.remove('tucked');distance=0;lastY=scrollY
 if(from&&find.value.trim()&&!searchFrom){
  // 찾기를 그만두면 읽던 자리로 돌아오도록 주소에 절까지 적어 둔다.
  searchFrom=from
  if(store.qLast)history.replaceState(null,'','#'+store.qLast)
 }
 if(!find.value.trim()){searchFrom=0;scoped=false}
 shown=location.hash
 let hash=location.hash.slice(1),[n,v]=hash.split(':').map(Number),b=books[n-1],q=find.value.trim().normalize('NFC')
 $('#home').className=!hash?'active':''
 $('#marks').className=hash==='marks'?'active':''
 setTitle(q?'검색':b?n+'장 '+b.name:hash==='marks'?'북마크':'꾸란 새번역')
 $('#title').disabled=!q&&!hash
 $('#title').setAttribute('aria-expanded','false')
 const asked=q.match(/^(?:주즈|juz)\s*(\d{1,2})$/i)||q.match(/^(\d{1,2})\s*주즈$/)
 if(asked&&juz[asked[1]-1]){const [a,c]=juz[asked[1]-1];return results(index.filter(r=>r.n===a&&r.v===c),'')}
 if(q)return results(index.filter(r=>q===r.n+':'+r.v||r.t.includes(q)||(!/^\d+$/.test(q)&&books[r.n-1].title.includes(q)&&r.v===1)||q===String(r.n)&&r.v===1),'검색 결과가 없어요. 낱말을 줄이거나 2:255처럼 장과 절로 찾아보세요.',q)
 if(hash==='intro')return introPage()
 if(hash==='marks')return results(index.filter(r=>marks.includes('quran:'+r.n+':'+r.v)),'본문의 절 번호를 누르면 여기에 저장돼요.')
 if(!b){
 const [last,verse]=(store.qLast||'1:1').split(':').map(Number)
 const resume='<button class="resume" data-go="'+last+':'+verse+'"><img alt="" src="icon.png"><span><small>'+(store.qLast?'이어 읽기':'첫 장 읽기')+'</small><b>'+last+'장 '+esc(books[last-1].name)+' · '+verse+'절</b></span><i aria-hidden="true">›</i></button>'
 const introLink='<button class="introLink" data-go="intro"><strong>서론</strong><span>번역 원칙과 작업의 기록</span><b>›</b></button>'
 const tabs='<div class="segments" id="views" role="group" aria-label="찾아가기">'+Object.entries(views).map(([k,label])=>'<button data-view="'+k+'" aria-pressed="'+(k===view)+'">'+label+'</button>').join('')+'</div>'
 main.innerHTML=resume+recentView(store.qLast?last:0)+introLink+tabs+(view==='juz'?juzView():view==='verse'?verseView(last,verse):surahView())
 if(view==='surah')$('#sort').onchange=e=>{sort=store.qSort=e.target.value;keepScroll(render);if(pointer==='key')$('#sort').focus({preventScroll:true})}
 if(view==='verse')$('.pick').onchange=e=>{picked=Number(e.target.value);keepScroll(render)}
 return}

 main.innerHTML=surahPart(n)
 enter(n);syncTools();extendDown()
 const target=document.getElementById('v'+n+'-'+v)
 if(target)target.classList.add('hit')
 const settle=()=>{if(target||cfg.flow==='scroll')(target||$('.surah[data-n="'+n+'"]')).scrollIntoView();else scrollTo(0,0);takeAnchor();lastY=scrollY;distance=0}
 settle();extendUp();settle()
 remember()
}
// 앱을 열 때 보이는 안내. ‘다시 보지 않기’를 고르면 설정에서만 연다. 그림은 실제 단추에서 가져와 늘 같게 한다.
const welcome=$('#welcome')
const tour=[
 ['#home','수라와 절 고르기','위쪽 제목을 누르면 다른 수라나 절로 바로 가요.'],
 ['#glass','찾기','낱말, 수라 이름, 2:255 같은 절 번호로 찾아요.'],
 ['#toggleNotes','주석 보기','본문의 작은 숫자를 누르면 설명이 열려요.'],
 ['#parallel','아랍어 원문과 대조하기','아래쪽 원문 대조를 누르면 절마다 원문이 보여요.'],
 ['#marks','북마크','절 번호를 누르면 저장되고, 책갈피 단추에 모여요.'],
 ['#settings','내게 맞추기','설정에서 글꼴, 글자 크기, 배경, 보기 방식을 바꿔요.']
]
function showWelcome(){
 welcome.innerHTML='<div class="tour" tabindex="-1"><img src="icon.png" alt=""><h2 id="welcomeTitle">꾸란 의미의 한국어 새번역</h2><p>이렇게 읽을 수 있어요.</p><ul>'+tour.map(([from,name,text])=>'<li>'+$(from+' svg').outerHTML+'<div><b>'+name+'</b><span>'+text+'</span></div></li>').join('')+'</ul></div><div class="begin"><label><input type="checkbox" id="hush"'+(store.qWelcome==='off'?' checked':'')+'>다시 보지 않기</label><button id="begin">읽기 시작</button></div>'
 for(const el of document.body.children)if(el!==welcome)el.inert=true
 welcome.hidden=false;$('.tour').focus({preventScroll:true})
 $('#begin').onclick=()=>{
  if($('#hush').checked)store.qWelcome='off';else store.removeItem('qWelcome')
  welcome.hidden=true
  for(const el of document.body.children)el.inert=false
 }
}
$('#help').onclick=()=>{dlg.close();showWelcome()}
function setMark(ref,on){
 marks=marks.filter(x=>x!==ref);if(on)marks.push(ref)
 store.qBookmarks=JSON.stringify(marks)
 const el=main.querySelector('.verse[data-mark="'+ref+'"]')
 if(el){el.classList.toggle('saved',on);el.setAttribute('aria-pressed',on)}
}
// 북마크를 잘못 풀었을 때 되돌린다. 손이나 초점이 머무는 동안에는 사라지지 않는다.
let undoTimer
function offerUndo(ref){
 const box=$('#undo'),button=document.createElement('button'),[,n,v]=ref.split(':')
 button.textContent='되돌리기'
 button.onclick=()=>{
  setMark(ref,true);box.replaceChildren()
  if(location.hash==='#marks')render()
  main.querySelector('.verse[data-mark="'+ref+'"]')?.focus({preventScroll:true})
 }
 box.replaceChildren(n+'장 '+v+'절 북마크를 풀었어요.',button)
 const wait=()=>{clearTimeout(undoTimer);undoTimer=setTimeout(()=>box.matches(':hover,:focus-within')?wait():box.replaceChildren(),8000)}
 wait()
}
document.onclick=e=>{
 // 주석 목록을 펴고 접을 때는 누른 자리를 붙든다.
 const fold=e.target.closest('.notes summary')
 if(fold){fold.id='fold';anchor={id:'fold',top:topOf(fold)};setTimeout(()=>{fold.removeAttribute('id');takeAnchor()},300)}
 let el=e.target.closest('button,sup');if(!el)return
 let d=el.dataset
 if('go'in d)go(d.go)
 if(d.view){view=store.qView=d.view;keepScroll(render)}
 if(el.id==='title')picker.hidden?openPicker():closePicker(true)
 if(d.pick){pickTab=d.pick;openPicker()}
 if('scope'in d){scoped=!!d.scope;render()}
 if(d.note)pointer==='mouse'?toList(el):el===openSup?closeNote():openNote(el)
 if(d.back)toText(Number(d.back))
 if(d.mark&&e.timeStamp-closedAt>400){
  const on=!marks.includes(d.mark)
  setMark(d.mark,on)
  if(on)$('#undo').replaceChildren();else offerUndo(d.mark)
 }
}
find.oninput=render
find.onkeydown=e=>{if(e.key==='Escape'){find.value='';header.classList.remove('searching');find.blur();render();return}if(e.key==='Enter')$('.result')?.click()}
history.scrollRestoration='manual'
window.onhashchange=()=>{find.value='';render()}
render()
if(store.qWelcome!=='off'&&!sessionStorage.qRefresh)showWelcome()
sessionStorage.removeItem('qRefresh')
for(const f of new Set([cfg.face,cfg.nameFace]))if(f!=='italic')useFace(f)
