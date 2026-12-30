'use strict'
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches
let frameId=0,sequence=0
function setMotion(flag){
 paused=flag
 document.documentElement.classList.toggle('still',flag)
 if(flag){sequence++;cancelAnimationFrame(frameId);document.querySelectorAll('.stage canvas').forEach(n=>{n.width=n.width});document.querySelectorAll('.entry').forEach(n=>{n.style.visibility='visible';n.getAnimations().forEach(a=>a.cancel())})}
}
setMotion(paused)
// Home / Figma ring states. Angles are clockwise in CSS, opposite to Figma.
// [main turn, spring stiffness, damping, duration, exported hover viewBox widths]
const ringMotion=[
 [-165,150,18,1020,[]], // Archer uses the two group angles and a fitted spring.
 [112,158,17,1020,[677,670,733]],
 [-48,181,20,1020,[735,710,675]],
 [71,215,20,1020,[661,736,717]],
 [-134,97,14,1020,[736,579,710]],
 [122,260,21,1020,[717,633,725]],
 [-101,305,19,1020,[610,701,736]],
 [68,109.2,15,1015,[677,735,713]],
 [-128,143,16,1020,[730,608,718]]
]
function homeRing(i){
 const [turn,stiffness,damping,ms,boxes]=ringMotion[i]
 // Sample the unit-mass damped spring. CSS transitions reverse from the current angle.
 const decay=damping/2,frequency=Math.sqrt(stiffness-decay**2)
 const steps=Array.from({length:51},(_,k)=>{
  if(k===50)return 1
  const t=k*ms/50000
  return (1-Math.exp(-decay*t)*(Math.cos(frequency*t)+decay/frequency*Math.sin(frequency*t))).toFixed(5)
 })
 const layers=(i===0?[turn]:[turn,-.62*turn,.45*turn]).map((angle,index)=>{
  const url='assets/rings/'+i+'-'
  // The hover export includes the final rotation and a larger, centered bounding box.
  const active=boxes.length?`<img class="lit" draggable="false" alt="" src="${url}${index+3}.svg" style="width:${boxes[index]/520*100}%">`:''
  return `<span class="orbit" style="--turn:${angle}deg"><img class="rest" draggable="false" alt="" src="${url}${index}.svg">${active}</span>`
 }).join('')
 return `<div class="medal" aria-hidden="true" style="--duration:${ms}ms;--ease:linear(${steps.join(',')});--diameter:${(i===0?632:520)/460*100}%">${layers}</div>`
}
function puppet(i){
 const [T,y,x,s,side,path,anchor,angle,delay,light,c]=heroes[i].motion
 const edges={L:[[-50,150],[-50,-50]],R:[[150,150],[150,-50]],T:[[150,-50],[-50,-50]],B:[[150,150],[-50,150]]}
 const pct=pt=>pt.map(x=>x+'%').join(' ')
 const clip=d=>'polygon('+[...path,...edges[d]].map(pct).join(',')+')'
 const inv={T:'B',B:'T',L:'R',R:'L'}[side]
 const src='assets/i'+i+'.webp'
 const axis='LR'.includes(side)?0:1,sign='LT'.includes(side)?-1:1
 const edge=path.map(pt=>pt.map((n,j)=>j===axis?n+sign*1.05:n))
 const base='polygon('+[...edge,...edges[inv]].map(pct).join(',')+')'
 return `<div class="puppet" role="img" aria-label="${heroes[i].name}" style="--pivot:${pct(anchor)};--angle:${angle}deg;--lag:${delay-T*.5}s">
 <img alt="" draggable="false" style="clip-path:${base}" src="${src}"><img alt="" draggable="false" class="joint" style="clip-path:${clip(side)}" src="${src}">
 <span style="left:${light[0]}%;top:${light[1]}%;--light:#${c}"></span></div>`
}
// A shared vertical entrance keeps the carousel centered, including on replay.
const homePath=['0%','29%',.68,0,0,-1.8,780]
// Other pages retain each character's own approach vector and rebound.
const paths=[
 ['-66%','20%',.43,-21,3,-3,820],['35%','-55%',.27,21,-4,5,1020],
 ['0%','-66%',1.22,0,0,7,880],['38%','-11%',.4,25,-3,2,840],
 ['0%','35%',.25,-17,0,-5,1150],['-75%','12%',.68,-21,5,-1,720],
 ['65%','30%',.45,34,-6,-6,800],['22%','54%',.64,15,-4,-7,1320],
 ['0%','6%',.08,-12,0,-3,920]]
function animate(i,form=0){
 const run=++sequence
 cancelAnimationFrame(frameId)
 const stage=document.querySelector('.stage')
 if(!stage)return
 const entry=stage.querySelector('.entry'),canvas=stage.querySelector('canvas')
 const [T,y,x,s]=heroes[i].motion
 stage.style.cssText=`--time:${T}s;--rise:${y/8}%;--lean:${x/8}%;--sy:${1+s}`
 if(paused)return
 const home=!!stage.closest('.featured')
 const [dx,dy,scale,rot,rx,ry,ms]=home?homePath:paths[i]
 if(home)form=0
 entry.getAnimations().forEach(a=>a.cancel())
 const ctx=canvas.getContext('2d')
 ctx.clearRect(0,0,canvas.width,canvas.height)
 const img=entry.querySelector('img')
 entry.style.visibility=img.complete?'visible':'hidden'
 function begin(){
  if(run!==sequence||!stage.isConnected||paused)return
  entry.style.visibility='visible'
  const peak=home?1.035:i===2?1.015:(form===1?1.13:form===2?1.04:1)*1.065
  const transform=(x,y,z,r)=>`translate(${x},${y}) rotate(${r}deg) scale(${z})`
  entry.animate([
   {opacity:0,transform:transform(dx,dy,scale,rot),filter:'brightness(2.5) blur(5px)',easing:'cubic-bezier(.18,.74,.24,1)'},
   {offset:.55,opacity:1,transform:transform(rx+'%',ry+'%',peak,-rot*.16),filter:'brightness(1.28) blur(0)',easing:'ease-in-out'},
   {offset:.8,opacity:1,transform:transform('0%',-ry*.17+'%',.987,rot*.045),filter:'brightness(1)',easing:'ease-out'},
   {opacity:1,transform:'translate(0,0) rotate(0deg) scale(1)',filter:'brightness(1)'}
  ],{duration:ms})
  const rect=stage.getBoundingClientRect()
  const size=Math.min(1200,Math.ceil(rect.width*1.56*devicePixelRatio))
  canvas.width=canvas.height=size
  ctx.scale(size/1000,size/1000)
  if(home&&i!==1)return glassEntrance(ctx,canvas,i,run)
  const palette=['#beff5d','#61eaff','#ffcd86','#e384ff','#e475ff','#ffd15d','#ffdf42','#ff9836','#ff8227']
  const color=palette[i],tau=2*Math.PI,rand=Math.random
  // Composite the glow once on the transparent effects layer.
  canvas.style.filter='drop-shadow(0 0 '+(rect.width*1.56*5/size)+'px '+color+')'
  const parts=Array.from({length:form===1?85:58},(_,j)=>({a:rand()*tau,r:120+rand()*320,s:rand()*6+1,t:rand()*.18,k:j%3}))
  const line=(p,w,c)=>{ctx.beginPath();p.forEach(([x,y])=>ctx.lineTo(x,y));ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}
  const bolts=[0,1,2].map(j=>Array.from({length:14},(_,k)=>[500+((j-1)*280)*(1-k/14)+rand()*92-46,k*34+40]))
  const birth=performance.now()
  function tick(now){
   if(run!==sequence||paused)return
   let t=(now-birth)/(ms+460)
   ctx.clearRect(0,0,1000,1000)
   if(t>=1)return
   ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round'
   const u=Math.max(0,(t-(i===2?.31:.14))*1.6),a=Math.max(0,1-u)
   ctx.globalAlpha=Math.min(1,u*6)*a
   if(i===0||i===5||i===3){
    ctx.save()
    ctx.translate(500,490)
    ctx.rotate((i===0?-.55:i===3?-.1:.6)+(i===3?-1:1)*u*2.1)
    const radius=i===0?275:332
    const arc=ctx.createLinearGradient(0,-radius,0,radius)
    arc.addColorStop(0,color+'00');arc.addColorStop(.72,color);arc.addColorStop(1,'#ffffff')
    ctx.strokeStyle=arc;ctx.lineWidth=i===0?3:12
    ctx.beginPath();ctx.arc(0,0,radius,-1.55,1.28);ctx.stroke()
    if(i===0){ctx.rotate(1.28);ctx.fillStyle='#fff6a8';ctx.beginPath();ctx.moveTo(radius,28);ctx.lineTo(radius-10,-8);ctx.lineTo(radius+10,-8);ctx.fill()}
    ctx.restore()
   }
   if(i===4||i===8){
    ctx.save();ctx.translate(500,620);ctx.scale(1,.42);ctx.rotate(-u*1.7)
    ctx.strokeStyle=color;ctx.lineWidth=3
    const r=185+190*u
    for(let j=0;j<16;j++){
     ctx.rotate(tau/16)
     line([[r,0],[r+22,12],[r+38,0],[r+22,-12],[r,0]],3,color)
    }
    ctx.restore()
   }
   if(i===7){
    for(let j=0;j<7;j++){
     let side=j%2?1:-1,x=500+side*(210+j*26),y=880-u*720+j*18
     ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+side*50,y-56,x+side*18,y-164)
     ctx.strokeStyle='#ffe5bc';ctx.lineWidth=3;ctx.stroke()
    }
   }
   if(i===1){bolts.forEach((p,j)=>{if(t>.04+j*.079&&t<.28+j*.083){line(p,10,color+'65');line(p,2,'white')}})}
   if(i===0||i===3||i===5){
    for(let j=0;j<(i===0?3:1);j++){
     ctx.save();ctx.translate(500,510+j*28);ctx.rotate(i===0?-.32:i===3?.85:-.71)
     let x=-610+u*1860-j*64;line([[x-460,0],[x,0]],i===0?3:9,color);line([[x-200,0],[x,0]],2,'white');ctx.restore()
    }
   }
   if(i===4||i===8||form===2){
    ctx.save();ctx.translate(500,500);ctx.rotate(u*2)
    for(let j=0;j<3;j++){ctx.beginPath();ctx.arc(0,0,90+u*330,j*tau/3,j*tau/3+1.65);ctx.strokeStyle=color;ctx.lineWidth=7-j*2;ctx.stroke()}
    ctx.restore()
   }
   if(i===2||form===1){
    ctx.beginPath();ctx.ellipse(500,735,410*u,70*u,0,0,tau);ctx.strokeStyle=color;ctx.lineWidth=7*a;ctx.stroke()
   }
   for(const p of parts){
    let v=Math.max(0,Math.min(1,(t-p.t-(i===2?.25:.03))*1.42))
    if(!v||v===1)continue
    let angle=p.a+(i===4||i===8?v*1.8:0),r=(1-(1-v)**3)*p.r
    let x=500+Math.cos(angle)*r,y=490+Math.sin(angle)*r
    if(i===2){y=746-Math.abs(Math.sin(angle))*154*Math.sin(v*3.14)}
    if(i===7||i===8){y=815-v*p.r*1.48}
    ctx.save();ctx.globalAlpha=Math.sin(Math.PI*v)*.9;ctx.translate(x,y);ctx.rotate(angle+v*4)
    ctx.fillStyle=p.k?color:'#fff3c5'
    ctx.beginPath()
    if(i===6){ctx.ellipse(0,0,p.s*2.3,p.s*(.4+Math.abs(Math.sin(v*12))),0,0,tau);ctx.strokeStyle='#ffab29';ctx.lineWidth=2;ctx.stroke()}
    else if(i===0||i===4||form===2){ctx.moveTo(-p.s*1.7,0);ctx.lineTo(0,p.s*.68);ctx.lineTo(p.s*1.7,0);ctx.lineTo(0,-p.s*.68)}
    else ctx.rect(-p.s/2,-p.s/2,p.s,p.s*1.6)
    ctx.fill();ctx.restore()
   }
   ctx.restore();frameId=requestAnimationFrame(tick)
  }
  frameId=requestAnimationFrame(tick)
 }
 if(img.complete)begin();else img.decode().then(begin,begin)
}

