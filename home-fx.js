'use strict'
// Home entrance accents in a 1000-unit square. Render only during the entrance.
// All light is translucent. The bright cores use additive blending on one surface.
function glassEntrance(ctx,canvas,i,run){
 const colors=[
  ['#baff55','#65ffce'],null,['#ffb069','#ffe9c8'],['#bb80ff','#7eeaff'],
  ['#d566ff','#66ffcf'],['#ffce56','#fff5dc'],['#ffcd40','#45ffba'],
  ['#ff6a32','#ffd26f'],['#ff5426','#ffce45']
 ]
 const [a,b]=colors[i],white='#ffffff',tau=2*Math.PI
 const clamp=v=>Math.max(0,Math.min(1,v))
 const out=v=>1-(1-clamp(v))**3
 const pulse=v=>clamp(v*6)*clamp((1-v)*2.35)
 const rand=Math.random
 const sparks=Array.from({length:38},(_,k)=>({angle:k*2.4,delay:rand()*.22,range:205+rand()*253,size:rand()*6+2}))
 const gem=new Path2D('M-26 -11L-11 -29L11 -29L26 -11L0 26Z')
 const crystal=new Path2D('M0 -58L18 -12L10 24L0 40L-12 23L-19 -9Z')
 const stone=new Path2D('M-24 -7L-14 -25L15 -19L27 8L5 22L-20 13Z')
 const dart=new Path2D('M50 0L-30 -24L-13 0L-30 24Z')
 const tongue=new Path2D('M0 21Q-37 12 -9 -24Q-12 -8 0 -4Q19 -30 0 -62C53 -18 29 18 0 21Z')
 const glint=new Path2D('M0 -17L3 -3L14 0L3 3L0 17L-3 3L-14 0L-3 -3Z')
 // Reuse two soft light textures throughout the entrance, including on HiDPI.
 const lights=new Map()
 const lens=(x,y,r,color,opacity=1)=>{
  if(opacity<=0)return
  let light=lights.get(color)
  if(!light){
   light=document.createElement('canvas')
   light.width=light.height=192
   const paint=light.getContext('2d')
   const g=paint.createRadialGradient(96,96,0,96,96,96)
   g.addColorStop(0,white+'cf');g.addColorStop(.14,color+'8f');g.addColorStop(.5,color+'33');g.addColorStop(1,color+'00')
   paint.fillStyle=g;paint.fillRect(0,0,192,192)
   lights.set(color,light)
  }
  const old=ctx.globalAlpha
  ctx.globalAlpha*=opacity;ctx.drawImage(light,x-r,y-r,r*2,r*2);ctx.globalAlpha=old
 }
 function place(x,y,angle,scale,opacity,draw){
  if(opacity<=0||scale<=0)return
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);ctx.globalAlpha*=opacity;draw();ctx.restore()
 }
 function stroke(path,color,w){
  ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke(path)
 }
 function prism(path,facets,col){
  const g=ctx.createLinearGradient(-22,-24,24,21)
  g.addColorStop(0,white+'d8');g.addColorStop(.26,col+'6a');g.addColorStop(.46,col+'19')
  g.addColorStop(.76,col+'8e');g.addColorStop(1,white+'d0')
  ctx.fillStyle=g;ctx.fill(path)
  stroke(path,col+'6a',6);stroke(path,white+'d0',1.5)
  if(facets)stroke(facets,col,1.4)
 }
 const lines=[
  new Path2D('M-30 -24L-13 0L50 0'),null,
  new Path2D('M-24 -7L2 -3L15 -19M2 -3L5 22'),
  new Path2D('M0 -58L-5 -8L0 40M-19 -9L-5 -8L18 -12M-5 -8L10 24'),
  null,null,new Path2D('M-26 -11L26 -11M0 26L-11 -11L0 -29L11 -11L0 26')
 ]
 // A tapered ribbon with a bright edge, never a solid outline.
 function tail(len,width,col,bend=0){
  const g=ctx.createLinearGradient(-len,0,0,0)
  g.addColorStop(0,col+'00');g.addColorStop(.66,col+'4f');g.addColorStop(1,white+'e5')
  ctx.beginPath();ctx.moveTo(-len,bend)
  ctx.quadraticCurveTo(-len*.36,-width,0,0);ctx.quadraticCurveTo(-len*.32,width,-len,bend)
  ctx.fillStyle=g;ctx.fill()
 }
 function orbit(y,r,flat,angle,col,opacity,width){
  place(500,y,0,1,opacity,()=>{
   ctx.scale(1,flat);ctx.rotate(angle)
   const g=ctx.createLinearGradient(0,-r,0,r)
   g.addColorStop(0,col+'00');g.addColorStop(.65,col+'77');g.addColorStop(1,white+'ef')
   ctx.beginPath();ctx.arc(0,0,r,-1.56,1.28);ctx.strokeStyle=g;ctx.lineWidth=width;ctx.stroke()
   ctx.rotate(1.28);ctx.translate(r,0);ctx.scale(1,1/flat);lens(0,0,36,col)
  })
 }
 const circle=r=>{const p=new Path2D();p.arc(0,0,r,0,tau);return p}
 const bubble=circle(20),coin=circle(23),rim=circle(16)
 const duration=[1370,0,1470,1450,1710,1190,1500,1520,1660][i]
 // Start on the first paint. A delayed frame should not skip an entire burst.
 let last,elapsed=0
 function tick(now){
  if(sequence!==run||paused||!canvas.isConnected)return
  if(last!==undefined)elapsed+=Math.min(now-last,80)
  last=now
  const t=clamp(elapsed/duration)
  ctx.clearRect(0,0,1000,1000)
  if(t>=1)return
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineJoin='round'
  if(i===0){
   // Three fletchings cut through counter-rotating wind currents.
   for(let j=0;j<3;j++){
    const v=clamp((t-.065*j)*1.52)
    place(96+830*v,645+j*74-375*v,-.42,1-j*.17,pulse(v),()=>{
     tail(475,13,a,-82);tail(335,5,b,46);lens(0,0,66,a)
     prism(dart,lines[i],a)
    })
    orbit(580-j*64,230+130*out(t),.32+j*.09,j*2.2+5.1*t,j%2?b:a,pulse(t),7-j)
   }
  }else if(i===2){
   // Impact wave splits into glass-like rock facets and rolling dust.
   const v=clamp((t-.21)*1.33)
   for(let j=0;j<3;j++)orbit(744,40+380*out(v),.14+.03*j,2.1*j+v*3,b,pulse(v),15-3*j)
   for(let j=0;j<14;j++){
    const u=clamp((v-(j%3)*.045)*1.18),side=j%2?1:-1
    const x=500+side*(90+(148+(j%6)*34)*out(u)),y=760-Math.sin(Math.PI*u)*(116+((j*79)%270))+63*u
    place(x,y,side*(u*3+j),.47+(j%4)*.31,pulse(u),()=>{
     prism(stone,lines[i],j%2?a:b);lens(-12,-13,30,a,.7)
    })
   }
   lens(500,746,195,a,pulse(v)*.88)
  }else if(i===3){
   // Beam splitters refract the blade into a crown of amethyst shards.
   for(let j=0;j<10;j++){
    const v=clamp((t-.045*(j%4))*1.22),angle=tau*j/10-.35+.56*out(v)
    const r=72+out(v)*(j%2?308:259),col=j%3?a:b
    place(500+Math.cos(angle)*r,505+Math.sin(angle)*r,angle,1,pulse(v),()=>{
     tail(r*.92,16,col)
     place(0,0,Math.PI/2,j%2?.86:1.28,1,()=>prism(crystal,lines[i],col))
     lens(34,0,56,col,.96)
    })
   }
   for(const side of [-1,1])place(500+side*302,900-730*out(t),-1.45,1,pulse(t*1.26),()=>tail(670,22,b))
  }else if(i===4){
   // Two spirals of potion bubbles rise into a magic seal.
   for(let j=0;j<16;j++){
    const v=clamp((t-j%8*.038)*1.38),angle=v*4.7+(j%2)*Math.PI+j*.082
    const col=j%3?a:b
    place(500+Math.cos(angle)*(245+v*116),798-635*v+58*Math.sin(angle),angle,.46+j%4*.32,pulse(v),()=>{
     prism(bubble,null,col);lens(-9,-10,13,col)
    })
   }
   for(let j=0;j<3;j++)orbit(663-t*171,160+182*out(t),.36+j*.05,-5*t+j*2.1,a,pulse(t),6)
   for(let j=0;j<9;j++){
    const angle=j*tau/9+out(t)*1.65
    place(500+328*Math.cos(angle),491+165*Math.sin(angle),angle,1.3,pulse(t),()=>{ctx.fillStyle=b;ctx.fill(glint)})
   }
  }else if(i===5){
   // Two sweeping edges meet in an X, then break into sparks.
   for(let j=0;j<2;j++){
    const v=clamp((t-j*.16)*1.58),d=j?1:-1
    place(500,500,d*.72,1,pulse(v),()=>{
     ctx.translate(-505+1030*out(v),0)
     tail(785,56,a,134);tail(758,7,b,110)
     lens(0,0,86,a)
    })
   }
   const v=clamp((t-.23)*1.7)
   orbit(519,95+233*out(v),.86,-3+4*v,a,pulse(v),11)
  }else if(i===6){
   for(let j=0;j<16;j++){
    const v=clamp((t-(j%5)*.046)*1.26),side=j%2?-1:1
    const x=500+side*(70+(150+j%5*48)*out(v)),y=745+102*v-(326+j*127%368)*Math.sin(v*Math.PI)
    place(x,y,j+v*4,.59+j%3*.29,pulse(v),()=>{
     if(j%3){
      ctx.scale(.22+.78*Math.abs(Math.cos(v*9+j)),1)
      prism(coin,null,a)
      stroke(rim,a,1.6);stroke(coin,a,1.6)
     }else prism(gem,lines[i],b)
     lens(11,-14,31,j%3?a:b)
    })
   }
  }else if(i===7){
   // Falling ember, ignition, expanding concentric air pressure.
   for(let j=0;j<3;j++){
    const d=t-j*.095,x=500+(j-1)*246,y=677+(j%2)*94
    const u=clamp(d*3.1),v=clamp((d-.31)*2)
    place(x,172+(y-172)*u*u,Math.PI/2,1,pulse(u),()=>{
     tail(235,20,a);lens(0,0,44,b);ctx.beginPath();ctx.arc(0,0,23,0,tau);ctx.strokeStyle=b;ctx.lineWidth=4;ctx.stroke()
    })
    place(x,y,0,1,pulse(v),()=>{
     lens(0,0,144,a)
     for(let q=0;q<10;q++){ctx.rotate(tau/10);place(154*out(v),0,0,1,1,()=>tail(109,12,q%2?a:b))}
     ctx.beginPath();ctx.arc(0,0,159*out(v),0,tau);ctx.lineWidth=8*(1-v);ctx.strokeStyle=b;ctx.stroke()
    })
   }
  }else if(i===8){
   for(let j=0;j<3;j++){
    const v=clamp((t-j*.067)*1.17),ang=v*4.9+j*tau/3,r=188+177*out(v)
    place(500+r*Math.cos(ang),520+r*.77*Math.sin(ang),ang+Math.PI,1,pulse(v),()=>{
     lens(0,0,99,a);prism(tongue,null,b)
     place(0,-3,.23,.5,1,()=>prism(tongue,null,a))
    })
    orbit(520,r,.77,ang-1.28,j?b:a,pulse(v),14)
   }
   for(let j=0;j<14;j++){
    const v=clamp((t-j%6*.05)*1.36)
    place(500+(j%2?-1:1)*(122+(j*37)%236)+Math.sin(v*8+j)*35,827-553*v,.3*Math.cos(v*9+j),.2+j%4*.11,pulse(v),()=>prism(tongue,null,a))
   }
  }
  for(const p of sparks){
   const v=clamp((t-p.delay-(i===2||i===7?.22:.055))*1.42)
   if(v<=0||v>=1)continue
   const ang=p.angle+(i===4||i===8?2*v:0),r=90+p.range*.76*out(v)
   const y=i===2||i===7?761-Math.abs(Math.sin(ang))*r*.82*Math.sin(v*Math.PI):509+Math.sin(ang)*r
   place(500+Math.cos(ang)*r,y,ang+v*3,p.size/10,Math.sin(v*Math.PI),()=>{ctx.fillStyle=p.size>5?white:b;ctx.fill(glint)})
  }
  ctx.restore()
  frameId=requestAnimationFrame(tick)
 }
 frameId=requestAnimationFrame(tick)
}
