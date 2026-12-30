'use strict'
const main=document.querySelector('main'),bar=document.querySelector('header')
const ids=['archer','dragon','giant','pekka','witch','barbarian','goblin','balloon','wizard']
const tones=[88,211,18,245,276,14,91,28,216],hues=[86,207,19,258,281,38,111,26,5]
const belt=[8,7,6,5,0,1,2,3,4],gems=[1,0,4,8,6,3,7,5,2],pairs=[2,7,8,4,3,0,2,1,2]
const sections=['home','intro','world','stone','community'],labels=['Home','Introduction','World','Stone','Community']
const $=s=>document.querySelector(s),nm=i=>heroes[i].name,slug=i=>ids[i],num=n=>String(n+1).padStart(2,'0')
const image=(src,alt='',cls='')=>`<img draggable="false" src="assets/${src}.webp" alt="${alt}" class="${cls}">`
const link=(k,i,t,cls='',p='')=>`<a class="${cls}" href="#${k}/${slug(i)}${p?'/'+p:''}">${t}</a>`
const btn=(act,t,cls='')=>`<button type="button" class="${cls}" data-action="${act}">${t}</button>`
const circle=(act,t,alt)=>`<button class="round" data-action="${act}" aria-label="${alt}">${t}</button>`
const arrows=()=>`<div class="arrows">${circle('prev','‹','Previous character')}${circle('next','›','Next character')}</div>`
const dots=(order,k)=>`<div class="dots">${order.map(i=>link(k,i,`<span class="sr">${nm(i)}</span>`,i===hero?'selected':'')).join('')}</div>`
const title=t=>`<h1>${t}</h1>`,kicker=t=>`<div class="kicker">${t}</div>`
const thumbs=(i,j=-1)=>Array.from({length:6},(_,x)=>i*6+x).filter(v=>v!==j)
let hero=0,key='home',h
const order=()=>belt
const step=n=>{const a=order();return a[(a.indexOf(hero)+n+9)%9]}
const navKey=()=>({map:'world',region:'world',codex:'stone',stars:'stone',guides:'community'})[key]||key
function header(){
 bar.innerHTML=`<div class="tools">${circle('motion','',paused?'Enable motion':'Pause motion')}${circle('replay','','Replay entrance')}</div>${link('home',hero,'<img src="assets/armory/brand.png" alt="Clash Royale">','brand')}<nav>${sections.map((k,j)=>link(k==='world'?'map':k,hero,'<span class="sr">'+labels[j]+'</span>',navKey()===k?'current':'')).join('')}</nav>`
 for(const b of bar.querySelectorAll('button'))b.title=b.getAttribute('aria-label')
}
function person(i,src='h'+i,cls=''){
 const intro=src[0]==='i'
 return `<div class="stage ${cls}" data-id="${i}" data-swipe><div class="entry"><div class="breathe">${intro?puppet(i):image(src,nm(i),'figure')}</div></div><canvas aria-hidden="true"></canvas></div>`
}
function summary(i){
 return ['A sharp eye and a steady bow. She picks off targets from beyond the wall.','One bolt leaps from tower to tower. Keep an eye on the sky.','This gentle giant saves his biggest punches for the defenses.','Behind the iron mask, a violet blade waits for one clean strike.','One wave of her staff calls an army out of the ground.','A battle cry, a flash of steel, and a rush straight to the front.','First to the vault and last to leave a single coin behind.','A patchwork balloon with a dangerous delivery for the towers.','A spark in his palm becomes a blazing storm in seconds.'][i]
}
function home(){
 const wing=side=>`<div class="rail ${side>0?'right':'left'}">${(side>0?[1,2,3]:[-3,-2,-1]).map(d=>{
  const i=step(d)
  return link('home',i,`<span style="--t:${hues[i]}">${image('t'+i,nm(i))}</span><b>${heroes[i].cn}</b>`,'depth-'+Math.abs(d))
 }).join('')}</div>`
 const stats=[['Ground & air','Long','Ranged','Fast'],['Ground & air','Chain','Flying','Slow'],['Defenses','Close','Melee','Slow'],['Ground','Close','Melee','Steady'],['Ground & air','Long','Summon','Steady'],['Ground','Close','Melee','Fast'],['Resources','Close','Melee','Swift'],['Defenses','Drop','Flying','Slow'],['Ground & air','Long','Splash','Steady']][hero]
 return `<div class="heading">${btn('prev','<img src="assets/armory/prev.png" alt="Prev">')}<h2>TOP CHARACTERS</h2>${btn('next','<img src="assets/armory/next.png" alt="Next">')}</div>
 <div class="home-name">${title(h.name)}${kicker(h.bio[0])}</div>
 <div class="synopsis">${summary(hero)} ${link('intro',hero,'More →')}</div>
 ${wing(-1)}${wing(1)}${homeRing(hero)}
 ${link('intro',hero,person(hero),'featured')}
 <div class="bottom">${dots(belt,'home')}<div class="stats">${stats.map((s,i)=>`<div><i><img alt="" src="assets/armory/${['target','reach','attack','speed'][i]}.png"></i><span>${['Target','Reach','Attack','Speed'][i]} <b>${s}</b></span></div>`).join('')}</div></div>`
}

function render(spec){
 armory.close()
 const url=location.hash.slice(1)||'home/archer'
 const [route,id]=url.split('/')
 if(route!=='home'){
  key=route
  return prototype.enter(url,spec)
 }
 prototype.leave()
 key='home'
 const i=Math.max(0,ids.indexOf(id))
 hero=i
 h=heroes[hero]
 document.title=h.name+' · Home | Clash Atlas'
 document.body.className=key
 const st=document.body.style
 st.setProperty('--disc','url("assets/armory/disc'+i+'.png")')
 st.setProperty('--h',tones[i]);st.setProperty('--tone',hues[i]);st.setProperty('--scene',`url(assets/b${i}.webp)`);st.setProperty('--accent','#'+h.motion[10])

 main.innerHTML=home()
 main.scrollTop=main.scrollLeft=0
 header();animate(hero)
 prototype.warmHome(hero)
 window.scrollTo(0,0)
}
function dispatch(act){
 if(act==='motion'){setMotion(!paused);header();if(!paused)animate(hero)}
 if(act==='replay'){if(paused){setMotion(false);header()}animate(hero)}
 if(act==='prev'||act==='next')location.hash='home/'+slug(step(act==='next'?1:-1))
}
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-action]')
 if(a&&key==='home')dispatch(a.dataset.action)
})
window.addEventListener('keydown',e=>{
 if(armory.open)return
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(key!=='home')return prototype.keyboard(e)
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();dispatch(e.key==='ArrowLeft'?'prev':'next')}
})
let start
window.addEventListener('pointerdown',e=>{if(e.target.closest('[data-swipe],.painting'))start=[e.clientX,e.clientY]})
window.addEventListener('pointercancel',()=>start=null)
window.addEventListener('pointerup',e=>{if(!start)return
 const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null
 if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)){dispatch(dx<0?'next':'prev');window.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation()},{capture:true,once:true,signal:AbortSignal.timeout(220)})}
})

let historyDepth=history.state?.depth||0
history.replaceState({depth:historyDepth},'')
window.addEventListener('hashchange',()=>{
 historyDepth=history.state?.depth??historyDepth+1
 history.replaceState({depth:historyDepth},'')
 render()
})
render()
