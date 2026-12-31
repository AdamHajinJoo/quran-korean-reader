// 모서리 곡선. 곡률이 변에서 0으로 시작해 길이 L 동안 11차 smoothstep으로 k까지 오르고,
// 원호로 돈 다음 반대쪽 변으로 같은 방식으로 내려온다. 길이는 모두 반지름 r=1 기준이다.
//  S(u) = 462u⁶ − 1980u⁷ + 3465u⁸ − 3080u⁹ + 1386u¹⁰ − 252u¹¹
//  L긴변은 늘 1.05, L짧은변은 자리에 따라 0~1.05. 짧은 변에 자리가 전혀 없는 알약은 따로 그린다(pill). k는 원호 중심이 긴 변에서 1만큼 떨어지는 값 1.011
(()=>{
const turn=u=>u**7*(66-u*(247.5-u*(385-u*(308-u*(126-21*u))))) // S의 적분
const solve=(low,high,over)=>{for(let i=0;i<22;i++){const mid=(low+high)/2;if(over(mid))high=mid;else low=mid}return low}
// 변에서 안쪽으로 휘는 구간의 점 [변 방향, 안쪽, 각도]
function ramp(L,k,steps=6){
 const points=[[0,0,0]],fine=6,h=L/steps/fine
 let x=0,y=0
 for(let i=0;i<steps*fine&&L;i++){
  const angle=k*L*turn((i+.5)/steps/fine)
  x+=Math.cos(angle)*h;y+=Math.sin(angle)*h
  if((i+1)%fine===0)points.push([x,y,k*L*turn((i+1)/steps/fine)])
 }
 return points
}
// k는 L에 따라 매끄럽게 변하므로 0.04마다 한 번만 풀고 사이는 이어 쓴다.
const peaks=Array.from({length:28},(_,i)=>solve(.99,1.2,k=>{const [,y,a]=ramp(i*.04,k).at(-1);return y+Math.cos(a)/k<1}))
const peak=L=>{const i=Math.min(26,Math.floor(L/.04));return peaks[i]+(peaks[i+1]-peaks[i])*(L/.04-i)}
const center=(L,k)=>{const [x,y,a]=ramp(L,k).at(-1);return [x-Math.sin(a)/k,y+Math.cos(a)/k]}
// 두 변에서 쓸 수 있는 길이(long, short)에 맞는 모서리 하나. 긴 변이 x축, 꼭짓점이 원점이다.
const shapes=new Map()
function corner(long,short){
 long=Math.min(long,1.53);short=Math.min(short,1.53)
 const id=long.toFixed(3)+' '+short.toFixed(3)
 if(shapes.has(id))return shapes.get(id)
 const b=short>=1.53?1.05:solve(0,1.05,L=>center(L,peak(1.05))[0]+1>short)
 const reach=(L,k=peak(L))=>center(L,k)[0]+center(b,k)[1]
 let a=1.05
 if(reach(a)>long)a=solve(0,a,L=>reach(L)>long)
 const k=peak(a),near=ramp(a,k),far=ramp(b,k),[cx]=center(a,k),[fy,fx]=center(b,k)
 const width=cx+fx,height=fy+1
 const points=near.map(([x,y,t])=>[width-x,y,t])
 const from=near.at(-1)[2],to=Math.PI/2-far.at(-1)[2]
 for(let i=1;i<4;i++){const t=from+(to-from)*i/4;points.push([width-cx-Math.sin(t)/k,1-Math.cos(t)/k,t])}
 points.push(...far.reverse().map(([y,x,t])=>[x,height-y,Math.PI/2-t]))
 // 두 점과 접선 각도로 3차 곡선을 만든다.
 const curve=[points[0].slice(0,2)]
 points.forEach(([x,y,t],i)=>{
  if(!i)return
  const [x0,y0,t0]=points[i-1],arm=Math.hypot(x-x0,y-y0)/(3*Math.cos((t-t0)/4)**2)
  curve.push([x0-Math.cos(t0)*arm,y0+Math.sin(t0)*arm],[x+Math.cos(t)*arm,y-Math.sin(t)*arm],[x,y])
 })
 const result={a,b,k,width,height,curve}
 if(shapes.size>2000)shapes.clear()
 shapes.set(id,result)
 return result
}
// 알약(r = 높이/2)의 모서리. MissionAlarm의 SmoothShape.kt와 같은 모양이다(2026-12-31).
//  곡률이 1.051 동안 0에서 봉우리(약 1.10)까지 오르고, 0.5 동안 1.011로 내려온 다음 원호로 끝점까지 간다.
//  폭이 모자라면 두 길이를 scale배로 함께 줄인다. 폭과 높이가 같으면 원이다.
const RISE=1.051,FALL=.5,BEND=2.969,EASE=.112,TIP=.011,BULGE=.005
function pill(scale){
 const rise=RISE*scale,fall=FALL*scale,round=scale<1e-3,tip=round?1:1+TIP*scale*scale
 const cuts=round?[0]:[...Array.from({length:33},(_,i)=>rise*i/32),...Array.from({length:8},(_,i)=>rise+fall*(i+1)/8)]
 const n=2*BEND+1,m=3*BEND+1
 const risen=u=>(1-EASE)*(3*u**n/n-2*u**m/m)+EASE*(u*u-u**3/3)
 const angle=(top,s)=>{ // 봉우리가 top일 때 s에서 변과 이루는 각도
  if(round)return 0
  if(s<=rise)return top*rise*risen(s/rise)
  const v=(s-rise)/fall
  return top*rise*risen(1)+tip*(s-rise)+(top-tip)*fall*(v-v**3+v**4/2)
 }
 const step=(top,from,to)=>{
  let dx=0,dy=0
  ;[1,4,2,4,1].forEach((w,i)=>{const t=angle(top,from+(to-from)*i/4),h=w*(to-from)/12;dx+=h*Math.cos(t);dy+=h*Math.sin(t)})
  return [dx,dy]
 }
 const sum=(top,axis)=>cuts.slice(1).reduce((x,to,i)=>x+step(top,cuts[i],to)[axis],0)
 // 원호의 중심이 변에서 정확히 1만큼 떨어지는 봉우리
 const gap=top=>sum(top,1)+Math.cos(angle(top,rise+fall))/tip-1
 let top=round?tip:1.1
 if(!round)for(let i=0;i<5;i++){const f=gap(top);top-=f/((gap(top+1e-5)-f)/1e-5)}
 const end=angle(top,rise+fall),reach=sum(top,0)+(1-Math.sin(end))/tip
 const curve=()=>{
  let x=reach,y=0
  const out=[[x,y]]
  for(let i=1;i<cuts.length;i++){
   const third=(cuts[i]-cuts[i-1])/3,from=angle(top,cuts[i-1]),to=angle(top,cuts[i]),[dx,dy]=step(top,cuts[i-1],cuts[i])
   out.push([x-third*Math.cos(from),y+third*Math.sin(from)])
   x-=dx;y+=dy
   out.push([x+third*Math.cos(to),y-third*Math.sin(to)],[x,y])
  }
  const turn=(Math.PI/2-end)/4,arm=4/3*Math.tan(turn/4)/tip,at=t=>[(1-Math.sin(t))/tip,1-Math.cos(t)/tip]
  for(let i=0;i<4;i++){
   const s=end+turn*i,e=s+turn,[ax,ay]=at(s),[bx,by]=at(e)
   out.push([ax-arm*Math.cos(s),ay+arm*Math.sin(s)],[bx+arm*Math.cos(e),by-arm*Math.sin(e)],[bx,by])
  }
  return out
 }
 return {top,reach,curve}
}
const pills=new Map()
function pillCorner(half){ // half = (폭/2)/r. 변의 가운데부터 끝점까지 돌려준다.
 const id=Math.min(1.82,Math.floor(half*1024)/1024)
 if(!pills.has(id)){
  if(pills.size>300)pills.clear()
  const full=pill(1)
  pills.set(id,(full.reach<=id?full:pill(solve(0,1,scale=>pill(scale).reach>id))).curve())
 }
 const curve=pills.get(id),most=BULGE*Math.min(1,(half-1)/.4)
 if(most<=0)return curve
 // 위아래 변을 가운데까지 아주 약하게 볼록하게 한다. 가운데의 높이와 끝점은 그대로다.
 const far=x=>(half-x)/half,into=(x,y)=>y+most*far(x)**2*(1-y)**2
 const start=curve[0][0],edge=into(start,0),third=(half-start)/3
 return [[half,0],[half-third,0],[start+third,edge-third*2*most*far(start)/half],...curve.map(([x,y],i)=>{
  if(i%3===0)return [x,into(x,y)]
  // 조절점은 가까운 끝점에서 뻗은 방향을 함께 휘어 옮긴다.
  const [x0,y0]=curve[i%3===1?i-1:i+1],u=far(x0)
  return [x,into(x0,y0)+(y-y0)*(1-2*most*u*u*(1-y0))-2*most*u/half*(x-x0)*(1-y0)**2]
 })]
}
// [왼위, 오른위, 오른아래, 왼아래] 반지름인 w×h 상자의 외곽선. 시계 방향이다.
function outline(w,h,radii,at=0){
 const fit=Math.min(1,...[[w,0,1],[h,1,2],[w,2,3],[h,3,0]].map(([side,i,j])=>side/(radii[i]+radii[j]||1)))
 const r=radii.map(x=>x*fit),n=v=>+(v+at).toFixed(3)
 let d=''
 r.forEach((radius,i)=>{
  // 왼위 모서리 틀에서 만들고 나머지는 뒤집어 놓는다.
  const place=(x,y)=>[i===1||i===2?w-x:x,i>1?h-y:y]
  let points=[place(0,0)]
  if(radius>.01){
   // 이웃한 모서리도 둥글면 변을 나눠 쓰고, 아니면 다 쓴다.
   const roomX=w*radius/(radius+r[i^1]),roomY=h*radius/(radius+r[3-i]),wide=roomX>=roomY
   const long=Math.max(roomX,roomY)/radius,short=Math.min(roomX,roomY)/radius
   const curve=short<1+1/1024?pillCorner(long):corner(long,short).curve
   points=curve.map(([x,y])=>wide?place(x*radius,y*radius):place(y*radius,x*radius))
   // 점은 긴 변에서 짧은 변으로 간다. 상자를 시계 방향으로 돌게 맞춘다.
   if(wide===(i%2===0))points.reverse()
  }
  const [start,...rest]=points.map(p=>p.map(n).join(' '))
  d+=(d?'L':'M')+start+(rest.length?'C'+rest.join(' '):'')
 })
 return d+'Z'
}
const paths=new Map()
function cached(w,h,radii,at=0){
 const id=[w,h,...radii,at].join()
 if(!paths.has(id)){if(paths.size>3000)paths.clear();paths.set(id,outline(w,h,radii,at))}
 return paths.get(id)
}
// 그림자나 누르는 자리가 상자 밖으로 나가는 것은 배경만(:before), 나머지는 통째로 자른다.
const behind='#readingTools,#picker,#noteCard,#undo,#fontNotice,sup,.verse,.segments>[aria-pressed=true],.step>:nth-child(2),.field'
const cut='button:not(.verse),select,input:not(.begin input),summary,dialog,nav,.panel,.segments,.step,#preview,#status,.juz,.arabic,.scrollTable,.notes li,.introLink,.pickBody,.tour>img,#gate img'
const all=behind+','+cut
// 재는 일과 바꾸는 일을 나눈다. 섞으면 요소마다 화면을 다시 계산한다.
const draw=list=>list.map(x=>measure(...x)).forEach(write=>write?.())
function measure(el,size){
 const w=size?.inlineSize??el.offsetWidth,h=size?.blockSize??el.offsetHeight
 if(!w||!h)return
 const style=getComputedStyle(el)
 const radii=['TopLeft','TopRight','BottomRight','BottomLeft'].map(k=>{
  const v=style['border'+k+'Radius'];return parseFloat(v)*(v.includes('%')?Math.min(w,h)/100:1)||0
 })
 const plain=!radii.some(Boolean)||w-h<1&&h-w<1&&Math.min(...radii)*2>=w-1 // 각지거나 동그란 것
 const path=plain?'':cached(w,h,radii),line=parseFloat(style.getPropertyValue('--stroke'))
 const behindOnly=el.matches(behind),panel=el.matches('dialog')
 return ()=>{
  // --stroke가 있으면 테두리 선도 같은 곡선으로 그린다.
  if(line)el.style.setProperty('--ring','path(evenodd,"'+(path||cached(w,h,radii))+cached(w-2*line,h-2*line,radii.map(r=>Math.max(0,r-line)),line)+'")')
  if(behindOnly)el.style.setProperty('--corner',plain?'none':'path("'+path+'")')
  else if(plain)el.style.clipPath=''
  // 설정 창은 상자 밖의 그림자를 남긴다.
  else el.style.clipPath=panel?'path(evenodd,"M-99 -99H'+(w+99)+'V'+(h+99)+'H-99ZM0 0H'+w+'V'+h+'H0Z'+path+'")':'path("'+path+'")'
 }
}
const sizes=new ResizeObserver(list=>{
 const live=list.filter(x=>x.target.isConnected||sizes.unobserve(x.target))
 draw(live.map(x=>[x.target,x.borderBoxSize[0]]))
})
const watch=root=>{
 if(root.nodeType!==1)return
 if(root.matches(all))sizes.observe(root,{box:'border-box'})
 for(const el of root.querySelectorAll(all))sizes.observe(el,{box:'border-box'})
}
if(CSS.supports('clip-path','path("M0 0Z")')){
 document.documentElement.classList.add('curved')
 new MutationObserver(list=>{
  const changed=new Set
  for(const m of list){
   if(m.type==='attributes'){if(m.target.matches(all))changed.add(m.target)}
   else m.addedNodes.forEach(watch)
  }
  draw([...changed].map(el=>[el]))
 }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','aria-pressed']})
 watch(document.body)
}
if(typeof module==='object')module.exports={corner,outline,pill,pillCorner}
})()
