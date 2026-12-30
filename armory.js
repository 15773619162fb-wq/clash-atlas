// Native modal over the existing Figma scene. No network, GPU library or video required.
const armory=(()=>{
 const axes=['Power','Range','Speed','Area','Control','Defense']
 const colors=['#ffef92','#adffff','#ffd08a','#f1abff','#ffceff','#fff6a4','#adffe4','#ffde73','#ffb240']
 const TAU=Math.PI*2, clamp=n=>Math.min(1,Math.max(0,n))
 const smooth=n=>{n=clamp(n);return n*n*(3-2*n)}
 const mix=(a,b,u)=>a+(b-a)*u
 let active
 const cache=new Map()
 function warm(index){
  if(!cache.has(index)){
   const paths=['weapon'+index+'.png','fx'+index+'.png']
   if(!index)paths.push('arrow.svg')
   const ready=Promise.all(paths.map(file=>{
    const image=new Image()
    image.src='assets/armory/'+file
    return image.decode().then(()=>image)
   }))
   cache.set(index,ready)
   ready.catch(()=>cache.delete(index))
   if(cache.size>3)cache.delete(cache.keys().next().value)
  }
  return cache.get(index)
 }
 function close(){active?.close()}
 function markup(item){
  const base=item.steps[0].stats,end=item.steps.at(-1).stats
  return `<div class="panel"></div><div class="eyebrow"><span>INTRODUCTION     /     ARMORY</span></div>
   <button data-do="close" aria-label="Close armory">×</button>
   <section class="copy-block"><div class="who"></div>
   <h2 id="weapon-title" class="${item.title.length>11?'long':''}">${item.title}</h2>
   <div class="fact"><div class="topic">TRAIT</div><p>${item.trait}</p></div>
   <div class="fact"><div class="topic">UPGRADE EFFECT</div><p>${item.effect}</p></div></section>
   <div class="studio"><canvas role="img" aria-label="${item.title} — ${item.signature}"></canvas></div>
   <div class="signature"><span>${item.signature}</span></div>
   <div class="chart"><div class="chart-state"></div><svg viewBox="0 0 460 400" aria-label="Weapon attributes"></svg>
   <div class="legend"><span>Concept ratings    /    10</span></div></div>
   <div class="result">${end.map((v,j)=>v>base[j]?'<span>'+axes[j]+' &nbsp;+'+(v-base[j])+'</span>':'').join('')}</div>
   <div class="progress"></div>
   <div class="panel-button"><span class="status" role="status" hidden></span>
   <button data-do="upgrade" autofocus>Upgrade&nbsp; ›</button>
   <button data-do="replay" hidden>Replay</button><button data-do="reset" hidden>Reset</button></div>`
 }
 function chart(svg,base){
  function point(j,r,ry=r){return [230+Math.sin(j*TAU/6)*r,199-Math.cos(j*TAU/6)*ry]}
  const polygon=values=>values.map((v,j)=>point(j,v*12).join(',')).join(' ')
  svg.innerHTML=`<g stroke="#91b1d14d" fill="#13294230">
   ${[10,8,6,4,2].map(v=>'<polygon points="'+polygon(axes.map(()=>v))+'"/>').join('')}
   ${axes.map((_,j)=>'<path d="M230 199 L'+point(j,120).join(' ')+'"/>').join('')}</g>
   <polygon points="${polygon(base)}" fill="#b9dbff21" stroke="#bed3e4a6"/>
   <polygon class="value" fill="var(--accent)" fill-opacity=".34" stroke="var(--accent)" stroke-width="3"/>
   ${axes.map((a,j)=>'<circle r="5" fill="white"/><text font-size="16" font-weight="700" text-anchor="middle" dominant-baseline="central" x="'+point(j,181,148)[0]+'" y="'+point(j,181,148)[1]+'"></text>').join('')}`
  const poly=svg.querySelector('.value'),dots=svg.querySelectorAll('circle'),labels=svg.querySelectorAll('text')
  let last=''
  return values=>{
   const pts=polygon(values)
   if(pts===last)return
   last=pts
   poly.setAttribute('points',pts)
   values.forEach((v,j)=>{
    const [x,y]=point(j,v*12),n=Math.round(v),delta=n-base[j]
    dots[j].setAttribute('cx',x);dots[j].setAttribute('cy',y)
    const label=axes[j]+'  '+n+(delta?'  +'+delta:'')
    if(labels[j].textContent!==label){
     labels[j].textContent=label
     labels[j].setAttribute('fill',delta?'#ffcf6b':'#fff9ed')
     labels[j].style.fontFamily=delta?'Lilita':'Nunito'
    }
   })
  }
 }
 function show(index,trigger){
  close()
  const item=armoryData[index],steps=item.steps,dlg=document.createElement('dialog')
  dlg.className='armory';dlg.setAttribute('aria-labelledby','weapon-title')
  dlg.style.setProperty('--accent',item.color)
  dlg.innerHTML=markup(item)
  document.body.append(dlg)
  const get=q=>dlg.querySelector(q),canvas=get('canvas'),status=get('.status')
  const buttons=Array.from(get('.panel-button').querySelectorAll('button'))
  const who=get('.who'),level=get('.chart-state'),radar=chart(get('svg'),steps[0].stats)
  const reduced=()=>paused||matchMedia('(prefers-reduced-motion: reduce)').matches
  const clock=[0,280]
  for(let j=1;j<11;j++)clock.push(clock[j]+steps[j].ms)
  let raf=0,display,start,marked,hiddenAt,waiting=false
  function state(phase,focus=false){
   const final=phase==='upgraded',busy=phase==='upgrading'
   dlg.dataset.phase=phase
   who.textContent=item.role+'    /    LEVEL  '+(final?'02':'01')
   level.textContent=final?'LEVEL 02    /    ENHANCED':busy?'UPGRADING    /    0%':'LEVEL 01    /    BASE'
   buttons.forEach(b=>b.hidden=busy||(b.dataset.do==='upgrade'?final:!final))
   status.hidden=!busy
   if(!busy){
    radar(steps[final?11:0].stats)
    dlg.dataset.frame=steps[final?11:0].id
    canvas.style.cursor='pointer'
    if(focus)buttons.find(b=>!b.hidden).focus({preventScroll:true})
   }else{
    canvas.style.cursor='default'
    get('[data-do="close"]').focus({preventScroll:true})
   }
  }
  function request(){if(!raf&&!document.hidden&&display&&dlg.open)raf=requestAnimationFrame(loop)}
  function loop(now){
   raf=0
   const quiet=reduced(),duration=clock[11]
   let playing=start!=null
   if(playing&&(quiet||now-start>=duration)){start=null;playing=false;state('upgraded',true)}
   const final=dlg.dataset.phase==='upgraded'
   let stage=final?11:0
   if(playing){
    const elapsed=Math.max(0,now-start)
    let j=0
    while(j<10&&clock[j+1]<=elapsed)j++
    const blend=smooth((elapsed-clock[j])/(clock[j+1]-clock[j]))
    stage=j+blend
    if(marked!==j){
     marked=j
     dlg.dataset.frame=steps[j].id
     status.textContent=j<2?'Charging':j===2?'Seal unlocked':j<9?'Infusing':j===9?'Release':'Level up!'
    }
    const progress=clamp(elapsed/clock[10])
    level.textContent='UPGRADING    /    '+Math.round(progress*100)+'%'
    dlg.style.setProperty('--progress',progress)
    radar(steps[j].stats.map((v,k)=>mix(v,steps[j+1].stats[k],blend)))
   }
   const moving=display.draw(stage,now,quiet)
   if(playing||moving&&!quiet)request()
  }
  function play(reset){
   if(start!=null)return
   if(reset){waiting=false;state('base',true)}
   else if(reduced())state('upgraded',true)
   else{
    if(!display){waiting=true;return}
    start=performance.now();marked=null;state('upgrading')
   }
   request()
  }
  const controller=new AbortController(),options={signal:controller.signal}
  const session=active={close(){
   controller.abort()
   cancelAnimationFrame(raf);dlg.close();dlg.remove()
   if(active===session)active=null
   if(trigger.isConnected)trigger.focus({preventScroll:true})
  }}
  dlg.addEventListener('cancel',e=>{e.preventDefault();close()},options)
  dlg.onclick=e=>{
   const cmd=e.target.closest('button')?.dataset.do
   if(cmd==='close')close()
   else if(cmd||e.target===canvas)play(cmd==='reset')
  }
  window.addEventListener('resize',()=>{display?.resize();request()},options)
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden){hiddenAt=performance.now();cancelAnimationFrame(raf);raf=0}
   else{if(start!=null&&hiddenAt!=null)start+=performance.now()-hiddenAt;request()}
  },options)
  state('base')
  if(matchMedia('(orientation:portrait)').matches)buttons[0].autofocus=false
  dlg.showModal()
  if(!reduced())dlg.animate([{opacity:0},{opacity:1}],{duration:300,easing:'ease-out'})
  warm(index).then(images=>{
   if(!dlg.open)return
   display=studio(canvas,index,images,request,options)
   if(waiting){waiting=false;play(false)}
   request()
  }).catch(error=>{
   if(!dlg.open)return
   status.hidden=false;status.textContent='Artwork unavailable'
   buttons.forEach(b=>b.hidden=true)
   console.error(error)
  })
 }
 // Local coordinates use the same 600px stage as the Figma overlay.
 function studio(canvas,i,[art,flux,arrow],wake,options){
  const ctx=canvas.getContext('2d'),tone=armoryData[i].color,hot=colors[i]
  let ratio,px=0,py=0,tx=0,ty=0,previous=0,flare=0,over=false
  const texture=(width,paint)=>{
   const sheet=document.createElement('canvas')
   sheet.width=sheet.height=width
   paint(sheet.getContext('2d'),width)
   return sheet
  }
  const soft=c=>texture(128,g=>{
   const f=g.createRadialGradient(64,64,1,64,64,63)
   f.addColorStop(0,c);f.addColorStop(.38,c+'80');f.addColorStop(1,c+'00')
   g.fillStyle=f;g.fillRect(0,0,128,128)
  })
  const bloom=soft(tone),spark=soft(hot)
  const star=texture(72,g=>{
   g.fillStyle='#fff';g.fill(new Path2D('M36 0 Q40 32 66 36 Q40 39 36 72 Q32 39 6 36 Q32 32 36 0'))
  })
  const glint=texture(420,(g,d)=>g.drawImage(art,0,0,d,d))
  const mask=glint.getContext('2d')
  // Clip an animated caustic to the PNG alpha. Never illuminate its bounding box.
  function shine(p){
   mask.globalCompositeOperation='source-over'
   mask.clearRect(0,0,420,420)
   mask.drawImage(art,0,0,420,420)
   const x=p*770-180,f=mask.createLinearGradient(x,0,x+155,53)
   f.addColorStop(0,'#ffffff00');f.addColorStop(.52,'#fff');f.addColorStop(.7,hot+'88');f.addColorStop(1,'#ffffff00')
   mask.globalCompositeOperation='source-in';mask.fillStyle=f;mask.fillRect(0,0,420,420)
  }
  function stamp(sprite,x,y,d,rot=0,a=1){
   if(a<.006||d<=0)return
   ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.globalAlpha=clamp(a)
   ctx.drawImage(sprite,-d/2,-d/2,d,d);ctx.restore()
  }
  function crystal(x,y,d,rotation,a){
   ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.globalAlpha=clamp(a)
   ctx.fillStyle=tone;ctx.fillRect(-d/2,-d/2,d,d)
   ctx.fillStyle=hot;ctx.fillRect(-d/2,-d/2,d,d*.52)
   ctx.fillStyle='white';ctx.fillRect(-d/2,-d/2,d*.44,d*.35);ctx.restore()
  }
  // Seeded bursts make the same upgrade replayable while preserving pointer momentum.
  const dust=Array.from({length:108},(_,n)=>({
   a:TAU*((n*.618034)%1),delay:(n%11)*.017,r:84+(n*47%153),size:1.5+n%6,sign:n%2?1:-1
  }))
  function fragments(u){
   for(const f of dust){
    let t=clamp((u-f.delay)*1.25)
    if(t<=0||t>=1)continue
    const q=1-(1-t)**3,dir=f.a+q*.32*f.sign,r=f.r*q
    let x=Math.cos(dir)*r,y=Math.sin(dir)*r
    if(i===2||i===6){x*=1.1;y=100-Math.abs(y)*.78+85*t*t}
    if(i===0||i===4){x=x*.65+82*q;y=y*.7-68*q}
    if(i===7)y+=65*t*t
    const alpha=Math.sin(Math.PI*Math.sqrt(t))
    stamp(spark,x,y,f.size*3,0,alpha*.68)
    if(f.size>4)stamp(star,x,y,f.size*1.65,t*3,alpha)
    else crystal(x,y,f.size,dir,alpha)
   }
  }
  function echoes(u){
   const count=[3,5,6,4,3,3,7,8,6][i]
   for(let j=0;j<count;j++){
    const p=clamp((u-j*.016)*1.14),q=1-(1-p)**3
    const opacity=smooth(p*7)*(1-smooth((p-.55)*2.25))
    const a=(j+.5)/count*TAU+(1-q)*1.8
    let x=175*q*Math.sin(a),y=-175*q*Math.cos(a),angle=0
    let d=[132,72,26,95,172,162,32,43,76][i]*q
    switch(i){
     case 0: angle=(-46+j*22)*Math.PI/180;x=185*q*Math.cos(angle);y=185*q*Math.sin(angle);break
     case 1: angle=j*1.1;d*=.9+.23*Math.sin(p*36+j);break
     case 2: case 6: x=(j-(count-1)/2)*60*q;y=123-80*Math.sin(p*Math.PI)*(j%3)/2+35*p;break
     case 3: angle=a+Math.PI*.25;break
     case 4: x=-(50+j*48)*q;y=-x;break
     case 5: x=-(69+j*48)*q;y=(88-j*78)*q;angle=(j-1)*.7;break
     case 8: angle=a+2;break
    }
    stamp(bloom,x,y,d*1.48,0,opacity*.58)
    if(i===2||i===6)crystal(x,y,d*.78,a,opacity)
    else if(i===7){stamp(spark,x,y,d*1.6,0,opacity);stamp(star,x,y,d,a,opacity)}
    else stamp(i===0?arrow:art,x,y,d,angle,opacity*([4,5].includes(i)?.55:.94))
   }
  }
  function badge(x,y,d,a){
   if(a<.01)return
   stamp(spark,x,y,d*1.8,0,a*.7)
   ctx.save();ctx.globalAlpha=a;ctx.translate(x,y)
   const f=ctx.createLinearGradient(0,-d/2,0,d/2)
   f.addColorStop(0,'white');f.addColorStop(.4,hot);f.addColorStop(1,tone)
   for(const [r,col] of [[.5,f],[.445,'#0b1b35']]){
    ctx.fillStyle=col;ctx.beginPath();ctx.arc(0,0,d*r,0,TAU);ctx.fill()
   }
   ctx.restore()
   stamp(bloom,x,y,d,0,a*.5);stamp(art,x,y,d*.7,0,a)
  }
  function resize(){
   ratio=Math.min(2,Math.max(1,canvas.getBoundingClientRect().width*devicePixelRatio/600))
   canvas.width=canvas.height=Math.round(600*ratio)
  }
  resize()
  canvas.onpointermove=e=>{
   const b=canvas.getBoundingClientRect()
   tx=clamp((e.clientX-b.left)/b.width)*2-1;ty=clamp((e.clientY-b.top)/b.height)*2-1
   over=true;wake()
  }
  canvas.onpointerleave=()=>{tx=ty=0;over=false;wake()}
  const sample=(values,k)=>mix(values[Math.floor(k)],values[Math.ceil(k)],k%1||0)
  function draw(k,now,quiet){
   const dt=Math.min(50,now-previous);previous=now
   const ease=1-Math.exp(-dt/85)
   px=quiet?0:mix(px,tx,ease);py=quiet?0:mix(py,ty,ease)
   flare=quiet?0:mix(flare,over?1:0,ease)
   const playing=k>0&&k<11,final=k===11
   const phase=sample([0,.025,.088,.21,.37,.55,.72,.86,.95,1,1.06,1.125],k)
   const rot=[195,265,-180,262,238,-300,207,216,-365][i]*phase*Math.PI/180
   const orbit=clamp((k-2)/8),angle=orbit*TAU
   const strike=smooth((k-9)*1.4)*(1-smooth(k-10))
   const gather=smooth((k-1)/5)*(1-smooth((k-8)/1.8))
   const release=clamp((k-9.16)/1.84)
   const flash=Math.sin(Math.PI*release)**4
   const ring=sample([426,453,442,433,440,448,450,445,443,385,459,449],k)
   ctx.setTransform(ratio,0,0,ratio,300*ratio,300*ratio)
   ctx.clearRect(-301,-301,602,602)
   ctx.save();ctx.translate(-px*8,-py*8)
   stamp(bloom,0,0,465+flash*101,0,.25+.12*flare+gather*.24+(final?.19:0))
   stamp(flux,0,0,ring,rot+px*.12,playing?.83:final?.68:.29+.2*flare)
   ctx.globalCompositeOperation='lighter'
   if(playing){
    stamp(flux,0,0,ring*.82,-rot,.22*gather)
    for(let j=0;j<10;j++){
     const a=angle-j*.087
     stamp(bloom,195*Math.sin(a),-195*Math.cos(a),110-5*j,0,.24*(1-j/11)*smooth(k-1))
    }
    if(release>0)fragments(release)
    for(const f of dust.slice(0,40)){
     const a=f.a+phase*5*f.sign,r=180+(f.r-160)*.7-70*gather
     stamp(star,Math.cos(a)*r,Math.sin(a)*r,f.size*1.65,a,gather*(.55+.38*Math.sin(a*4)))
    }
   }
   for(let j=0;j<24;j++){
    const a=j*TAU/24,lit=k>1&&a<=angle+.01
    const r=(207+4*Math.sin(a*3-angle*2))*(1-.18*gather**5+.1*flash)
    const x=r*Math.sin(a),y=-r*Math.cos(a)
    const d=(j%3?5:10)+(lit?3:0)
    if(lit)stamp(spark,x,y,d*2.65,0,.51)
    crystal(x,y,d,a+phase*3.8+.785,lit?.9:k?.58:.34)
   }
   ctx.restore()
   if(k>8&&playing)echoes(clamp((k-8)/3))
   const tilt=[-12,13,23,46,-16,-40,37,-21,80][i]
   let r=tilt*(gather-.48*strike)*Math.PI/180
   let x=[32,0,24,34,53,37,10,-3,0][i]*(strike-gather*.37)
   let y=[-21,5,43,26,-53,-22,35,42,0][i]*(strike-gather*.37)
   if(i===8)r=phase*320*Math.PI/180
   if(i===1){x+=Math.sin(phase*51)*9*gather;r*=Math.sin(phase*28)}
   if(i===5)x+=21*Math.sin(phase*34)*gather
   if(i===7)y=sample([0,7,-9,-17,-23,-28,-32,-40,-52,-60,43,0],k)
   const d=sample([309,290,315,296,284,276,281,286,296,247,[3,4,5,6].includes(i)?307:345,318],k)+6*flare
   x+=11*px;y+=10*py;r+=px*.096
   stamp(art,x,y,d,r)
   ctx.globalCompositeOperation='lighter'
   if(playing||flare>.01){
    const pass=playing?phase*2.55%1:.5+px*.39+py*.17
    shine(pass)
    stamp(glint,x,y,d,r,playing?.48:flare*.42)
   }
   if(flash>0)stamp(spark,x,y,310,0,flash*.6)
   ctx.globalCompositeOperation='source-over'
   badge(203*Math.sin(angle),-203*Math.cos(angle),sample([10,18,78,62,56,55,57,60,60,62,68,58],k),smooth(k-1))
   return Math.abs(px-tx)+Math.abs(py-ty)+Math.abs(flare-Number(over))>.002
  }
  return {draw,resize}
 }
 return {show,warm,close,get open(){return !!active}}
})()
