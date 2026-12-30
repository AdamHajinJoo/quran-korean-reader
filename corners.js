// 모서리 곡선. 곡률이 변에서 0으로 시작해 길이 L 동안 11차 smoothstep으로 k까지 오르고,
// 원호로 돈 다음 반대쪽 변으로 같은 방식으로 내려온다. 길이는 모두 반지름 r=1 기준이다.
//  S(u) = 462u⁶ − 1980u⁷ + 3465u⁸ − 3080u⁹ + 1386u¹⁰ − 252u¹¹
//  L긴변 = 1.68 − 0.6·L짧은변 (L짧은변 0~1.05). k는 원호 중심이 긴 변에서 1만큼 떨어지는 값(카드 1.011, 알약 1.028)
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
const peaks=Array.from({length:44},(_,i)=>solve(.99,1.2,k=>{const [,y,a]=ramp(i*.04,k).at(-1);return y+Math.cos(a)/k<1}))
const peak=L=>{const i=Math.min(42,Math.floor(L/.04));return peaks[i]+(peaks[i+1]-peaks[i])*(L/.04-i)}
const center=(L,k)=>{const [x,y,a]=ramp(L,k).at(-1);return [x-Math.sin(a)/k,y+Math.cos(a)/k]}
// 두 변에서 쓸 수 있는 길이(long, short)에 맞는 모서리 하나. 긴 변이 x축, 꼭짓점이 원점이다.
const shapes=new Map()
function corner(long,short){
 long=Math.min(long,1.82);short=Math.min(short,1.53)
 const id=long.toFixed(3)+' '+short.toFixed(3)
 if(shapes.has(id))return shapes.get(id)
 const b=short>=1.53?1.05:solve(0,1.05,L=>center(L,peak(1.68-.6*L))[0]+1>short)
 const reach=(L,k=peak(L))=>center(L,k)[0]+center(b,k)[1]
 let a=1.68-.6*b
 if(reach(a)>long)a=solve(0,a,L=>reach(L)>long)
 const k=peak(a),near=ramp(a,k),far=ramp(b,k),[cx]=center(a,k),[fy,fx]=center(b,k)
 const width=cx+fx,height=fy+1
 const points=near.map(([x,y,t])=>[width-x,y,t])
 const from=near.at(-1)[2],to=Math.PI/2-far.at(-1)[2]
 for(let i=1;i<4;i++){const t=from+(to-from)*i/4;points.push([width-cx-Math.sin(t)/k,1-Math.cos(t)/k,t])}
 points.push(...far.reverse().map(([y,x,t])=>[x,height-y,Math.PI/2-t]))
 const result={a,b,k,width,height,points}
 shapes.set(id,result)
 return result
}
// [왼위, 오른위, 오른아래, 왼아래] 반지름인 w×h 상자의 외곽선. 시계 방향이다.
function outline(w,h,radii,at=0){
 const fit=Math.min(1,...[[w,0,1],[h,1,2],[w,2,3],[h,3,0]].map(([side,i,j])=>side/(radii[i]+radii[j]||1)))
 const r=radii.map(x=>x*fit),n=v=>+(v+at).toFixed(3)
 let d='',last
 r.forEach((radius,i)=>{
  // 왼위 모서리 틀에서 만들고 나머지는 뒤집어 놓는다. 점마다 [x, y, 접선 x, 접선 y, 각도].
  const flipX=i===1||i===2,flipY=i>1
  const place=([x,y,dx,dy,t])=>[flipX?w-x:x,flipY?h-y:y,flipX?-dx:dx,flipY?-dy:dy,t]
  let points=[place([0,0,0,0,0])]
  if(radius>.01){
   // 이웃한 모서리도 둥글면 변을 나눠 쓰고, 아니면 다 쓴다.
   const roomX=w*radius/(radius+r[i^1]),roomY=h*radius/(radius+r[3-i]),wide=roomX>=roomY
   points=corner(Math.max(roomX,roomY)/radius,Math.min(roomX,roomY)/radius).points.map(([x,y,t])=>{
    x*=radius;y*=radius
    return place(wide?[x,y,-Math.cos(t),Math.sin(t),t]:[y,x,Math.sin(t),-Math.cos(t),t])
   })
   // 점은 긴 변에서 짧은 변으로 간다. 상자를 시계 방향으로 돌게 맞춘다.
   if(wide===(i%2===0))points=points.reverse().map(([x,y,dx,dy,t])=>[x,y,-dx,-dy,t])
  }
  points.forEach((p,j)=>{
   if(!d)d='M'+n(p[0])+' '+n(p[1])
   else if(!j)d+='L'+n(p[0])+' '+n(p[1])
   else{
    const arm=Math.hypot(p[0]-last[0],p[1]-last[1])/(3*Math.cos((p[4]-last[4])/4)**2)
    d+='C'+[last[0]+last[2]*arm,last[1]+last[3]*arm,p[0]-p[2]*arm,p[1]-p[3]*arm,p[0],p[1]].map(n).join(' ')
   }
   last=p
  })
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
if(typeof module==='object')module.exports={corner,outline}
})()
