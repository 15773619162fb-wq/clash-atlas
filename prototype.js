// Render the local Figma layer tree. Only authored reactions become controls.
const prototype=(()=>{
 const NS='http://www.w3.org/2000/svg'
 let revision=0,serial=0,base,overlay,variant,timer,anchor,overlayRequest=0
 const db={...sceneIndex,views:{},visuals:{},art:{},dictionary:{}}
 const loading=new Map()
 const flags=new Set(),paths=new Map()
 const layer=(name,attrs={},parent)=>{
  const el=document.createElementNS(NS,name)
  for(const [k,v] of Object.entries(attrs))if(v!==undefined)el.setAttribute(k,v)
  parent?.append(el)
  return el
 }
 function requestPack(name){
  // Classic scripts work from an extracted ZIP as well as over HTTPS.
  return new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src='scenes/'+name+'.js'
   script.onload=()=>{script.remove();resolve()}
   script.onerror=()=>{script.remove();reject(new Error('Failed to load '+script.src))}
   document.head.append(script)
  })
 }
 async function decodePack(name){
  if(!window.atlasPacks.has(name))await requestPack(name)
  const encoded=window.atlasPacks.get(name)
  window.atlasPacks.delete(name)
  let bytes
  if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(encoded)
  else{
   const binary=atob(encoded)
   bytes=new Uint8Array(binary.length)
   for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i)
  }
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const section=await new Response(stream).json()
  for(const k of Object.keys(section))Object.assign(db[k],section[k])
 }
 function loadPack(name){
  if(!loading.has(name)){
   loading.set(name,decodePack(name).catch(error=>{loading.delete(name);throw error}))
  }
  return loading.get(name)
 }
 function openData(id){
  return Promise.all([loadPack('common'),loadPack(db.packs[id])])
 }
 const decoded=new Map()
 function imageSource(v){
  const {i,crop}=v.f
  const small=(i>=3&&i<=8||i>=10&&i<=15)&&v.w/(crop?.[0][0]||1)<=260
  return 'assets/figma/'+(small?'thumbs/':'')+i+'.webp'
 }
 function warmImage(src,priority='low'){
  const cached=decoded.get(src)
  if(cached){
   if(priority==='high')cached.img.fetchPriority='high'
   return cached.ready
  }
  const img=new Image()
  img.decoding='async'
  img.fetchPriority=priority
  img.src=src
  const ready=img.decode().then(()=>img).catch(()=>{
   if(decoded.get(src)?.img===img)decoded.delete(src)
  })
  decoded.set(src,{img,ready})
  if(decoded.size>20)decoded.delete(decoded.keys().next().value)
  return ready
 }
 function pageImages(id,priority){
  const sources=new Set()
  const visit=n=>{
   const v=geometry(n)
   if(v.f?.i!==undefined)sources.add(imageSource(v))
   n.c?.forEach(visit)
  }
  visit(db.views[id])
  const weapon=armoryData.findIndex(w=>w.profile===id)
  if(weapon>=0)sources.add('assets/armory/entry'+weapon+'.png')
  return Promise.all(Array.from(sources,src=>warmImage(src,priority)))
 }
 function warmPage(id){
  if(!id||navigator.connection?.saveData)return
  const version=revision
  openData(id).then(()=>{
   if(version!==revision||base?.frame.id===id)return
   return pageImages(id,'low')
  }).catch(()=>{}) // An explicit visit will retry a failed preload.
 }
 function idle(fn){
  if(window.requestIdleCallback)requestIdleCallback(fn,{timeout:750})
  else setTimeout(fn,100)
 }
 function warmPortrait(i){
  if(i<0||navigator.connection?.saveData)return
  warmImage('assets/h'+i+'.webp')
  warmImage('assets/armory/disc'+i+'.png')
 }
 function warmHome(i){
  const version=revision
  if(navigator.connection?.saveData)return
  idle(()=>{
   if(revision!==version)return
   for(const offset of [-1,1])warmPortrait(step(offset))
  })
  // Leave the entrance free of unrelated gallery decoding during rapid browsing.
  // Pointing at the profile still prepares it immediately.
  setTimeout(()=>{
   if(revision===version)idle(()=>{
    if(revision===version)warmPage(db.routes['intro/'+ids[i]])
   })
  },paused?0:1700)
 }
 document.addEventListener('pointerover',event=>{
  const link=event.target.closest('a[href^="#"]')
  if(link){
   const [section,who]=link.hash.slice(1).split('/')
   if(section==='home')warmPortrait(ids.indexOf(who))
   else warmPage(db.routes[section==='map'?'map/archer':link.hash.slice(1)])
  }
  const hit=event.target.closest('.hit')
  if(hit){
   const action=hit.parentElement.model?.r?.find(([t])=>t.type==='ON_CLICK')?.[1][0]
   if(db.packs[action?.destinationId])warmPage(action.destinationId)
  }
 })
 const matrix=a=>'matrix('+a.join(',')+')'
 const unique=()=>'f'+ ++serial
 const geometry=n=>db.visuals[n.v]
 function paint(p,defs){
  if(!p||p.i!==undefined)return 'none'
  if(typeof p==='string')return p
  const id=unique(),[[a,c,x],[b,d,y]]=p.matrix,det=a*d-b*c
  const gradient=layer(p.rad?'radialGradient':'linearGradient',{id,gradientTransform:matrix([d/det,-b/det,-c/det,a/det,(c*y-d*x)/det,(b*x-a*y)/det])},defs)
  for(const [offset,col] of p.stops)layer('stop',{offset,'stop-color':col,'stop-opacity':p.o},gradient)
  return 'url(#'+id+')'
 }
 function shape(g,v,props={}){
  const {w,h}=v
  return v.t==='ELLIPSE'?layer('ellipse',{cx:w/2,cy:h/2,rx:w/2,ry:h/2,...props},g):layer('rect',{width:w,height:h,rx:Math.min(v.r||0,w/2,h/2),...props},g)
 }
 function clip(defs,n,v){
  const id=unique(),cp=layer('clipPath',{id},defs)
  shape(cp,v,{transform:matrix(n.a)})
  return 'url(#'+id+')'
 }
 function lettering(g,n,v){
  if(!paths.has(v.label)){
   const groups=db.art[v.label].map(([fill,runs])=>{
    let path=''
    for(let k=0;k<runs.length;k+=3){
     path+='M'+runs[k]+' '+runs[k+1]+db.dictionary[runs[k+2]]
    }
    return [fill,path]
   })
   paths.set(v.label,groups)
  }
  g.setAttribute('aria-label',n.text||n.n)
  g.setAttribute('role','img')
  for(const [color,d] of paths.get(v.label))layer('path',{fill:color,d},g)
 }
 function draw(g,n,v,defs){
  if(v.label!==undefined){lettering(g,n,v);return}
  const fill=paint(v.f,defs),stroke=paint(v.s,defs)
  if(v.path){
   for(const p of v.path)layer('path',{d:p.data,fill,'fill-rule':p.windingRule==='EVENODD'?'evenodd':'nonzero'},g)
   for(const p of v.stroke||[])layer('path',{d:p.data,fill:stroke,'fill-rule':p.windingRule==='EVENODD'?'evenodd':'nonzero'},g)
   return
  }
  if(v.f?.i!==undefined){
   const {crop,o}=v.f
   let x=0,y=0,width=v.w,height=v.h
   if(crop){
    width/=crop[0][0];height/=crop[1][1]
    x=-crop[0][2]*width;y=-crop[1][2]*height
   }
   const id=unique()
   shape(layer('clipPath',{id},defs),v)
   const masked=layer('g',{'clip-path':'url(#'+id+')'},g)
   layer('image',{href:imageSource(v),x,y,width,height,opacity:o,preserveAspectRatio:crop?'none':'xMidYMid slice'},masked)
  }else if(v.f)shape(g,v,{fill})
  if(v.s){
   const border={fill:'none',stroke,'stroke-width':v.sw,'stroke-dasharray':v.d?.join(' ')}
   if(v.inside){
    const id=unique()
    shape(layer('clipPath',{id},defs),v)
    border['clip-path']='url(#'+id+')'
    border['stroke-width']=2*v.sw
   }
   shape(g,v,border)
  }
 }
 function control(g,n,v,root){
  const click=n.r?.find(([t])=>t.type==='ON_CLICK')
  const drag=n.r?.find(([t])=>t.type==='ON_DRAG')
  if(!click&&!drag)return
  const caption=n.c?.find(ch=>geometry(ch).label!==undefined)
  const title=caption?.text||caption?.n||n.text||n.n
  // Several screens override the shared navigation with an identically
  // positioned link. Keep keyboard focus on the same top layer as the pointer.
  const bounds=[...n.a,v.w,v.h].join(',')
  root.hotspots.get(bounds)?.remove()
  const hit=layer('rect',{class:'hit',transform:matrix(n.a),width:v.w,height:v.h,'data-node':n.id,'data-label':n.n,role:'button','aria-label':title,tabindex:click?0:undefined},g)
  root.hotspots.set(bounds,hit)
  hit.style.cursor=click?'pointer':'grab'
  hit.style.touchAction=drag?'none':'manipulation'
  let start,ignore=false
  if(drag){
   hit.onpointerdown=e=>{start=[e.clientX,e.clientY];ignore=false;hit.setPointerCapture(e.pointerId)}
   hit.onpointercancel=()=>{start=null}
   hit.onpointerup=e=>{
    if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>7){ignore=true;act(drag[1],root)}
    start=null
   }
  }
  if(click){
   hit.onclick=e=>{if(!ignore)act(click[1],root,hit);ignore=false}
   hit.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act(click[1],root,hit)}}
  }
 }
 function playLayer(group,n,v){
  if(paused||!timelines[n.id])return
  const [a,b,c,d,x,y]=n.a
  group.style.transformOrigin=(x+(a*v.w+c*v.h)/2)+'px '+(y+(b*v.w+d*v.h)/2)+'px'
  // Each property has its own peaks. Figma's positive angles turn counterclockwise.
  const css={
   TRANSLATION_X:t=>'translateX('+t+'px)',
   TRANSLATION_Y:t=>'translateY('+t+'px)',
   ROTATION:t=>'rotate('+(-t)+'deg)',
   SCALE_Y:t=>'scaleY('+t+')'
  }
  for(const [name,points] of Object.entries(timelines[n.id])){
   const seconds=points.at(-1)[0]
   const frames=points.map(([time,value])=>({
    offset:time/seconds,easing:'ease-in-out',
    ...(name==='OPACITY'?{opacity:value}:{transform:css[name](value)})
   }))
   group.animate(frames,{duration:seconds*1000,iterations:n.id==='688:13230'?1:Infinity,
    composite:name==='OPACITY'?'replace':'add'})
  }
 }
 // Apply viewport adjustments outside the authored transforms. Animation and
 // hit testing continue to use the same Figma coordinates inside each group.
 function fitLayer(root,n,wrapper){
  const name=n.n,section=root.dataset.section
  if(section==='map'){
   if(name.startsWith('Atlas pin /')){
    const v=geometry(n)
    root.pin=[(n.a[4]+v.w/2-720)/720,(n.a[5]-45+v.h/2-405)/405]
   }
   if(/^(Atlas pin|Discover|Seal) \//.test(name)){
    const [x,y]=root.pin
    wrapper.style.translate='calc(var(--extra-x) * '+x+') calc(var(--extra-y) * '+y+')'
    return
   }
   if(/^(Nine Realms \/ Map|Ocean shade|South shore)$/.test(name))return 'stretch'
   return 'legend'
  }
  if(section==='community'||section==='guides'){
   if(/^(Scene |Edge light|Midnight|Veil|Spotlight viewer)/.test(name)||name.endsWith(' / Portrait'))return 'feature'
  }else if(/^(Panorama|Location|Location \/ .+|Scene \d+)$/.test(name))return 'scenery'
  if(/^(Reading light|Horizon|Ink|Nightfall|Aurora|Shade|Fade|Night|Dismiss backdrop|Back outside|Dismiss)$/.test(name))return 'stretch'
 }
 function tree(parent,n,defs,root,depth=0){
  const v=geometry(n)
  if(v.mask)return
  // Apply the frame placement outside the animated layers and their hit areas.
  if(n.placement){
   parent=layer('g',{transform:matrix(n.placement)},parent)
   if(depth===1&&root.dataset.section){
    const mode=fitLayer(root,n,parent)
    if(mode)parent.dataset.fit=mode
   }
  }
  const group=layer('g',{opacity:n.o,'data-layer':n.n},parent)
  group.model=n
  if(timelines[n.id])root.motionLayers.push(group)
  if(depth===1)root.topLayers.push(group)
  if(n.bind){group.dataset.flag=n.bind;group.style.display=flags.has(n.bind)?'':'none'}
  if(v.mix)group.style.mixBlendMode=v.mix.toLowerCase()
  if(v.fx?.length)group.style.filter=v.fx.map(e=>e.length===1?'blur('+e[0]/2+'px)':'drop-shadow('+e[0]+'px '+e[1]+'px '+e[2]/2+'px '+e[3]+')').join(' ')
  const a=matrix(n.a)
  const bleed=depth===0&&!!root.dataset.section
  if((depth||!root.reel)&&(v.f||v.s||v.label!==undefined||v.path))draw(layer('g',{transform:a,'data-fit':bleed?'stretch':undefined},group),n,v,defs)
  if(depth===1&&['Viewer / Scene journal','Editorial','Field notes'].includes(n.n))shape(group,v,{transform:a,fill:'transparent',class:'panel-stop'})
  control(group,n,v,root)
  if(n.c){
   const host=v.clip&&!bleed?layer('g',{'clip-path':clip(defs,n,v)},group):group
   let container=host
   for(const child of n.c){
    if(geometry(child).mask){
     const id=unique(),mask=layer('mask',{id,maskUnits:'userSpaceOnUse',x:-2000,y:-2000,width:6000,height:6000,'mask-type':'alpha'},defs)
     draw(layer('g',{transform:matrix(child.a)},mask),child,geometry(child),defs)
     container=layer('g',{mask:'url(#'+id+')'},host)
    }else tree(container,child,defs,root,depth+1)
   }
  }
  return group
 }
 function build(id,reel){
  const frame=db.views[id],v=geometry(frame)
  const el=layer('svg',{width:v.w,height:v.h,viewBox:'0 0 '+v.w+' '+v.h,'data-frame':id,'aria-label':frame.n,role:'group'})
  if(v.w===1440&&v.h===810)el.dataset.section=db.alias[id]?.split('/')[0]||'overlay'
  const defs=layer('defs',{},el)
  el.hotspots=new Map()
  el.topLayers=[]
  el.motionLayers=[]
  el.reel=reel
  const headerOnly=reel&&{...frame,r:[],c:frame.c.filter(c=>/^(Navigation|Go to |Crest \/)/.test(c.n))}
  const root=tree(el,headerOnly||frame,defs,el)
  if(['community','guides'].includes(el.dataset.section)){
   const who=db.alias[id].split('/')[1]
   const tab=layer('g',{class:'reel-tab'},root)
   if(!reel)layer('text',{x:483,y:110},tab).textContent='Hero reels'
   const bounds=reel?{x:1280,y:0,width:100,height:54,'data-layer':'Go to Community'}:{x:474,y:87,width:112,height:39}
   const label=reel?'Community':'Hero reels'
   const link=layer('rect',{...bounds,class:'hit',role:'link',tabindex:0,'aria-label':label,'data-label':label},tab)
   link.style.cursor='pointer'
   link.onclick=()=>location.hash=(reel?'community/':'reels/')+who
   link.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();link.onclick()}}
  }
  const weapon=armoryData.findIndex(w=>w.profile===id)
  if(weapon>=0){
   const item=armoryData[weapon]
   const g=layer('g',{'data-layer':'Weapon'},root)
   const bounds={x:244,y:534,width:160,height:48}
   layer('image',{...bounds,href:'assets/armory/entry'+weapon+'.png'},g)
   const button=layer('rect',{...bounds,rx:24,tabindex:0,class:'hit',role:'button','data-label':'Weapon','aria-label':'Weapon','data-node':item.button},g)
   button.style.cursor='pointer'
   button.onpointerenter=button.onfocus=()=>armory.warm(weapon)
   button.onclick=()=>armory.show(weapon,button)
   button.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();button.onclick()}}
  }
  el.frame=frame
  el.root=root
  el.style.width=v.w+'px';el.style.height=v.h+'px'
  return el
 }
 // Reuse detached pages, with a bounded cache to avoid retaining whole galleries.
 const recent=new Map()
 function retire(el){
  if(!el.isConnected)return
  for(const animation of el.getAnimations({subtree:true}))animation.cancel()
  el.remove()
  if(el.reel){el.reel.node.remove();return}
  if(!db.alias[el.frame.id])return
  disable(el,false)
  recent.set(el.frame.id,el)
  if(recent.size>5)recent.delete(recent.keys().next().value)
 }
 function takePage(id){
  const page=recent.get(id)||build(id)
  recent.delete(id)
  for(const el of page.querySelectorAll('[data-flag]'))el.style.display=flags.has(el.dataset.flag)?'':'none'
  for(const group of page.motionLayers)playLayer(group,group.model,geometry(group.model))
  return page
 }
 function disable(el,flag){
  el.toggleAttribute('inert',flag)
  if(flag)el.setAttribute('aria-hidden','true')
  else el.removeAttribute('aria-hidden')
  // SVG elements lack native HTML inert behavior in some browsers.
  for(const hit of el.querySelectorAll('.hit[tabindex]'))hit.setAttribute('tabindex',flag?'-1':'0')
 }
 let introFade
 function transition(old,next,spec){
  const ms=paused?0:Math.round((spec?.duration||0)*1000)
  if(!ms){if(old)retire(old);return 0}
  const opt={duration:ms,easing:({EASE_OUT:'ease-out',EASE_IN:'ease-in',EASE_IN_AND_OUT:'ease-in-out'})[spec.easing.type]||'linear'}
  // A single animation owns both the reveal and removal of the opaque backing
  // page. Independent opacity animations can finish on different paint frames.
  if(old?.dataset.section==='intro'&&next.dataset.section==='intro'){
   disable(old,true)
   // Give the browser one paint to rasterize the SVG before starting the clock.
   // A fully transparent layer can be skipped by the compositor.
   const fade=introFade=next.animate([{opacity:1/255},{opacity:1}],opt)
   fade.pause()
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(introFade===fade&&fade.playState==='paused')fade.play()
   }))
   const done=()=>{
    if(introFade===fade)introFade=null
    retire(old)
   }
   fade.finished.then(done,done)
   return ms
  }
  if(old){
   disable(old,true)
   // Keep the incoming opaque frame over the outgoing frame during a dissolve.
   const fade=old.animate([{opacity:1},{opacity:old.classList.contains('sheet')?0:1}],opt)
   fade.onfinish=()=>retire(old)
  }
  if(spec.type==='SMART_ANIMATE'&&old){
   const prev=new Map()
   for(const g of old.topLayers){
    const key=g.model.n
    if(!prev.has(key))prev.set(key,[])
    prev.get(key).push(g)
   }
   for(const g of next.topLayers){
    const from=prev.get(g.model.n)?.shift()
    if(!from)continue
    const u=geometry(from.model),v=geometry(g.model)
    if(u.w===v.w&&u.h===v.h&&from.model.o===g.model.o&&
       g.model.a.every((value,i)=>value===from.model.a[i]))continue
    const origin=(a,b)=>{
     const u=geometry(a),v=geometry(b)
     const m=new DOMMatrix(a.a).scale(u.w/(v.w||1)||1,u.h/(v.h||1)||1).multiply(new DOMMatrix(b.a).inverse())
     return {transform:m.toString(),opacity:a.o??1}
    }
    g.animate([origin(from.model,g.model),{transform:'none',opacity:g.model.o??1}],opt)
    from.animate([{transform:'none'},origin(g.model,from.model)],opt)
   }
  }
  if(spec.type==='MOVE_IN'){
   const distance=(geometry(base?.frame||next.frame).h+next.height.baseVal.value)/2
   next.animate([{transform:'translateY('+distance+'px)'},{transform:'none'}],opt)
  }else next.animate([{opacity:0},{opacity:1}],opt)
  return ms
 }
 function hide(){
  overlayRequest++
  if(!overlay)return
  base.parentElement.querySelectorAll('.sheet').forEach(el=>el.remove())
  overlay=variant=null
  disable(base,false)
  anchor?.focus({preventScroll:true});anchor=null
 }
 async function show(id,spec,target){
  const request=++overlayRequest
  if(!db.views[id])await openData(id)
  if(request!==overlayRequest||!base)return
  const next=build(id)
  if(!overlay)anchor=target
  disable(base,true)
  next.classList.add('sheet')
  base.parentElement.append(next)
  transition(overlay,next,spec)
  overlay=next;variant=null
  next.setAttribute('tabindex','-1');next.focus({preventScroll:true})
 }
 function study(id,spec){
  const slot=overlay.querySelector('[data-layer="Interactive study"]')
  const origin=slot.model.a
  if(!variant){
   variant=build(db.variants[overlay.frame.id])
   slot.replaceChildren(variant)
   variant.setAttribute('x',origin[4]);variant.setAttribute('y',origin[5])
  }
  const next=build(id)
  next.setAttribute('x',origin[4]);next.setAttribute('y',origin[5])
  slot.append(next)
  transition(variant,next,spec);variant=next
 }
 function introDestination(root,target,id){
  if(root.dataset.section!=='intro')return id
  // Allow only the portrait, the two arrow controls and keyboard events.
  // The Introduction tab also links to Archer but always targets her directly.
  if(target&&!['Group 5','Group 6','Swipe portrait'].includes(target.dataset.label))return id
  const pending=db.routes[location.hash.slice(1)]
  if(pending===root.frame.id||!db.alias[pending]?.startsWith('intro/'))return id
  const direction=root.frame.r.find(([t,actions])=>t.type==='ON_KEY_DOWN'&&actions[0].destinationId===id)
  if(!direction)return id
  const key=direction[0].keyCodes[0]
  const link=db.views[pending]?.r?.find(([t])=>t.type==='ON_KEY_DOWN'&&t.keyCodes.includes(key))
  return link?.[1][0].destinationId??id
 }
 function act(actions,root,target){
  if(![base,overlay,variant].includes(root)||overlay&&root===base)return
  for(const a of actions){
   let id=a.destinationId
   const spec=a.transition
   if(a.type==='CLOSE')hide()
   if(a.type==='BACK'&&history.state?.depth>0)history.back()
   if(a.type==='SET_VARIABLE'){
    if(a.variableValue.value)flags.add(a.variableId);else flags.delete(a.variableId)
    main.querySelectorAll('[data-flag]').forEach(el=>el.style.display=flags.has(el.dataset.flag)?'':'none')
   }
   if(a.navigation==='CHANGE_TO')study(id,spec)
   if(a.navigation==='SWAP'||a.navigation==='OVERLAY')show(id,spec,target)
   if(a.navigation==='NAVIGATE'){
    // During a burst the URL can be ahead of the visible page. Follow the
    // authored arrow links from the last requested character, including wrap.
    id=introDestination(root,target,id)
    const auto=root.frame.r?.some(([t])=>t.type==='AFTER_TIMEOUT')
    const timed=db.views[id]?.r?.find(([t])=>t.type==='AFTER_TIMEOUT')
    const replay=timed?.[1].some(a=>a.destinationId===root.frame.id)
    const url='#'+db.alias[id]
    if(auto||replay||id===root.frame.id)history.replaceState(history.state,'',url)
    else history.pushState({depth:(history.state?.depth||0)+1},'',url)
    render(spec)
   }
  }
 }
 function keyboard(e){
  if(base?.reel)return base.reel.keyboard(e)
  const root=overlay||base
  const r=root?.frame.r?.find(([t])=>t.type==='ON_KEY_DOWN'&&t.keyCodes.includes(e.keyCode))
  if(r){e.preventDefault();act(r[1],root)}
 }
 function fit(){
  if(!base)return
  const {w,h}=geometry(base.frame)
  const width=main.clientWidth,height=main.clientHeight
  if(!width||!height)return
  const scale=Math.min(width/w,height/h)
  const stage=base.parentElement.style
  const wide=Math.max(1,width/(w*scale)),tall=Math.max(1,height/(h*scale))
  // Same desktop height as Home's 6rem bar. The prototype uses one row on mobile.
  const barHeight=Math.min(width/24,height/15)/scale
  stage.setProperty('--wide',wide)
  stage.setProperty('--tall',tall)
  stage.setProperty('--cover',Math.max(wide,tall))
  stage.setProperty('--extra-x',(wide-1)*w/2+'px')
  stage.setProperty('--extra-y',(tall-1)*h/2+'px')
  stage.setProperty('--nav-height',barHeight+'px')
  stage.width=w+'px'
  stage.height=h+'px'
  stage.transform='translate(-50%,-50%) scale('+scale+')'
 }
 function leave(){revision++;overlayRequest++;clearTimeout(timer);introFade=null;base=overlay=variant=anchor=null}
 async function enter(url,spec){
  const current=++revision
  clearTimeout(timer)
  const [route,who,pos]=url.split('/')
  if(route==='map')url='map/archer'
  if(route==='world'&&!pos)url+='/0'
  const reel=['reels','story','shots'].includes(route)?reels.prepare(route,who,pos,warmImage):null
  if(reel)url='community/'+(ids.includes(who)?who:'archer')
  const id=db.routes[url]||db.routes[route+'/archer']||db.routes['intro/archer']
  await Promise.all([openData(id),reel?.ready])
  if(current!==revision)return
  if(route==='intro'){
   // Keep the current frame intact until all the artwork is decoded. Coalesce
   // repeated inputs while the last dissolve completes, without stacking SVGs.
   const fade=introFade
   if(fade&&fade.playState==='running')fade.updatePlaybackRate(2)
   await Promise.all([pageImages(id,'high'),fade?.finished.catch(()=>{})])
   if(current!==revision)return
   if(armory.open)armory.close()
   if(base?.frame.id===id){hide();return}
  }
  hide()
  const next=reel?build(id,reel):takePage(id)
  if(!base){
   main.innerHTML='<div id="prototype-stage"></div>'
   bar.replaceChildren()
  }
  sequence++;cancelAnimationFrame(frameId)
  document.body.className='prototype'
  document.title=(reel?.title||next.frame.n)+' | Clash Atlas'
  main.querySelector('.reel-outgoing')?.remove()
  const previous=base?.reel?.node
  if(reel)main.firstChild.append(reel.node)
  main.firstChild.append(next)
  const ms=transition(base,next,reel||base?.reel?null:spec)
  base=next;fit()
  reel?.show(previous)
  if(route==='intro'||route==='world')idle(()=>{
   if(current!==revision)return
   for(const [trigger,actions] of next.frame.r||[]){
    if(trigger.type!=='ON_KEY_DOWN')continue
    if(route==='intro'||[49,50,51].includes(trigger.keyCodes[0]))warmPage(actions[0].destinationId)
   }
  })
  const timeout=next.frame.r?.find(([t])=>t.type==='AFTER_TIMEOUT')
  if(timeout)timer=setTimeout(()=>{if(base===next)act(timeout[1],next)},ms+timeout[0].timeout*1000)
  window.scrollTo(0,0)
 }
 window.addEventListener('resize',fit)
 return {enter,leave,keyboard,warmHome}
})()
