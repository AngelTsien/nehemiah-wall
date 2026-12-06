(function(){
'use strict';
const V=1;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse=matchMedia('(pointer:coarse)').matches||matchMedia('(hover:none)').matches;
const SCRUB=.7;
const ST_=window.STORY,SECS=window.SECTIONS,N=ST_.length;
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>Array.from((r||document).querySelectorAll(s));
const main=$('#main'),probe=$('#probe');
const lerp=(a,b,t)=>a+(b-a)*t,sm=t=>t*t*(3-2*t),cl=t=>Math.max(0,Math.min(1,t));
const vars=p=>`--ink:${p.ink};--fg:${p.fg};--accent:${p.acc};--fog:${p.fog};--card:${p.card}`;
const pad2=n=>String(n).padStart(2,'0');
/* 图片宽高比（取自素材）与个别放大系数 */
const AR={cover:16/9,ruins:4/3,s4:1,s5:4/3,night:4/3,vision:4/3,build:3/4,wall:4/3,plot:4/3,fox:16/9,surround:4/3,shem:4/3,bribe:4/3,growth:4/3,sword:4/3,prayer:4/3,prayer2:16/9,ono:4/3,gates:4/3,restored:4/3};
const SC={build:1.22,s4:1.12};
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};

const chars=el=>{const t=el.textContent;el.textContent='';el.setAttribute('aria-label',t);Array.from(t).forEach(ch=>{const s=document.createElement('span');s.className='c';s.setAttribute('aria-hidden','true');s.textContent=ch;el.appendChild(s)});return $$('.c',el)};
const segs=el=>{const t=el.textContent;el.textContent='';el.setAttribute('aria-label',t);(t.match(/[^，。；！？：、]+[，。；！？：、]?|[，。；！？：、]/g)||[t]).forEach(x=>{const s=document.createElement('span');s.className='c';s.setAttribute('aria-hidden','true');s.textContent=x;el.appendChild(s)});return $$('.c',el)};

/* ---------- 构建 DOM ---------- */
const CVS={glow:[96,96],rays:[384,384],torch:[64,64]};
function fxHTML(f){
  const [t,x,y,w,c,a,k]=f;const [cw,ch]=coarse&&t==='rays'?[256,256]:CVS[t];
  return `<canvas class="cvx fx ${t}${t==='glow'&&!k?' breathe':''}${t==='rays'&&k?' still':''}" data-cv="${t}" data-c="${c}"${k?` data-k="${k}"`:''} width="${cw}" height="${ch}" style="--x:${x}%;--y:${y}%;--w:${w}%;--a:${a}"></canvas>`;
}
function sceneHTML(it,eager){
  let h=`<div class="scene${eager?' on show':''}" data-scene="${it.key}">`;
  if(it.img){
    const src=`img/${it.img}.webp?v=${V}`;
    h+=`<div class="grp" data-d=".3"><div class="ibox" style="--ar:${AR[it.img]};--f:${it.f||50}%;--sc:${SC[it.img]||1}"><img alt="" decoding="async" ${eager?`src="${src}"`:`data-src="${src}"`}>${(it.fx||[]).map(fxHTML).join('')}</div></div>`;
  }
  h+=`<div class="grp" data-d=".7"><canvas class="cvx fogband" data-cv="fogband" data-c="${it.pal.fog}" width="256" height="96"></canvas></div></div>`;
  return h;
}
/* 石墙：rows 行；中间留“破口”，最后才被堵上。返回 html */
function wallHTML(rows,opts){
  opts=opts||{};let h='';
  for(let r=0;r<rows;r++){
    const fromBottom=rows-1-r;let x=0,i=0,row='';
    const half=r%2?(.5+rnd()*.6):0;if(half){const w=half*10;row+=stone(w,x+w/2,fromBottom,'',rows);x+=w}
    while(x<96){
      const w=7+rnd()*9;const c=(x+w/2)/100;
      const gate=opts.gate&&fromBottom<2&&c>.43&&c<.57;
      row+=stone(w,c,fromBottom,gate?' sp':'',rows,!gate&&fromBottom===rows-1&&Math.abs(c-.5)<.09&&opts.cap);x+=w;i++;
    }
    h+=`<div class="wr">${row}</div>`;
  }
  if(opts.gate)h+=`<div class="gate" data-o="1"></div>`;
  return h;
}
function stone(w,c,fb,cls,rows,cap){
  const o=fb*.16+(.5-Math.abs(c-.5))*1.1+rnd()*.06;
  return `<i class="${cap?'cap':''}${cls}" style="--w:${w.toFixed(1)};--l:${(70+rnd()*20)|0}" data-o="${o.toFixed(3)}"></i>`;
}
const veil=(p,cls)=>`<canvas class="cvx veil${cls?' '+cls:''}" data-cv="veil" data-c="${p.card}" width="96" height="64" aria-hidden="true"></canvas>`;
const secs=[];const names=[];
const swords=`<div class="emblem" aria-hidden="true" data-k="emblem">
<svg viewBox="0 0 44 130" data-k="sword"><path class="f" d="M22 4l6 14v62h-12V18z"/><path d="M22 18v60"/><path d="M6 80h32M22 80v36M17 124h10M22 116v8"/></svg>
<svg class="tw" viewBox="0 0 60 130" data-k="trowel"><path class="f" d="M30 4l16 52H14z"/><path d="M30 12v44"/><path d="M26 56v12h8V56M30 68v44M24 112h12v12H24z"/></svg></div>`;
(function build(){
  ST_.forEach((it,i)=>{
    const sec=document.createElement('section');sec.id='s-'+i;sec.dataset.i=i;sec.dataset.type=it.type;sec.style.cssText=vars(it.pal);
    const S=it.sec?SECS[it.sec-1]:null;const no=`${pad2(i+1)} / ${ST_.filter(s=>s.type!=='outline').length}`;
    const stage=`<div class="stage">${sceneHTML(it,i===0)}</div>`;
    names[i]=it.title;
    if(it.type==='hero'){
      sec.className='hero';
      sec.innerHTML=`${stage}<div class="hero-pin">${veil(it.pal,'hv')}<p class="kick" data-k="fade">主日信息</p><h1 aria-label="堵住破口"><span class="l" data-k="tl">堵住</span><span class="r" data-k="tr">破口</span></h1><p class="hero-sub" data-k="fade">经文：尼希米记</p><div class="cue" data-k="fade"><span>SCROLL</span><i></i></div></div>`;
    }else if(it.type==='map'){
      sec.className='map';
      sec.innerHTML=`${stage}<div class="mpin"><div class="mtxt"><p class="kick"><b>历史背景</b><span>${no}</span></p><h2>历史背景</h2><p class="lines">${it.lines.map(l=>`<span>${l}</span>`).join('')}</p><span class="ref">${it.ref}</span>
        <div class="route-chip"><b>书珊</b><span class="bar"><i></i></span><b>耶路撒冷</b></div><p class="route-note">路线为示意</p></div>
        <div class="mapbox" role="img" aria-label="地图：尼希米从书珊到耶路撒冷的路线"><img alt="" decoding="async" data-src="img/map.webp?v=${V}"><canvas class="route" width="870" height="792"></canvas></div></div>`;
    }else if(it.type==='sec'){
      sec.className='sec';
      sec.innerHTML=`${stage}<div class="pin">${veil(it.pal)}<p class="seg" data-k="seg">${S.seg}</p><h2 aria-label="${S.name}"><span class="ln">${S.l1}</span><span class="ln">${S.l2}</span></h2><div class="rule" data-k="rule"></div><div class="swall" aria-hidden="true">${wallHTML(3,{cap:1})}</div></div>`;
    }else if(it.type==='pt'){
      sec.className='pt'+(it.prayer?' prayer':'');
      const cr=it.crack?`<svg class="crack" viewBox="0 0 26 100" preserveAspectRatio="none" aria-hidden="true"><path d="M13 0l-6 14 8 12-9 14 9 12-7 14 8 12-5 14"/></svg>`:'';
      sec.innerHTML=`${stage}<header class="pt-title">${veil(it.pal)}<p class="kick"><b>${S.seg}　${S.name}</b><span>${no}</span></p>${it.emblem?swords:''}<h2><span class="crackw">${it.title}${cr}</span></h2><p class="ctx">${it.ctx}</p></header>
        <div class="vs">${it.verses.map(v=>`<div class="vrow"><article class="vc"><span class="ref">【${v.ref}】</span><p class="vt">${v.t}</p>${it.emblem?`<div class="watch" aria-hidden="true"><span>天亮</span><span class="tr"><i data-k="sun"></i></span><span>星宿出现</span></div>`:''}</article></div>`).join('')}</div>`;
    }else if(it.type==='outline'){
      sec.className='outline';
      sec.innerHTML=`<div class="outline-page"><picture><source type="image/webp" srcset="img/outline.webp?v=1"><img src="img/outline.jpg?v=1" alt="" width="2048" height="1320" decoding="async"></picture></div>`;
    }else{
      sec.className='end';
      sec.innerHTML=`${stage}<div class="pin">${veil(it.pal)}<p class="kick" data-k="seg">结语</p><h2 aria-label="堵住破口"><span class="l" data-k="tl">堵住</span><span class="r" data-k="tr">破口</span></h2><p class="sub" data-k="sub">经文：尼希米记</p><div class="swall" aria-hidden="true">${wallHTML(5,{cap:1,gate:1})}</div></div><div class="endspace"></div>
        <div class="endnote"><button type="button" id="top">回到开头</button></div>`;
    }
    main.appendChild(sec);secs.push(sec);
  });
})();

/* ---------- UI ---------- */
const ui=$('#ui'),dotsEl=$('#dots'),toc=$('#toc'),overlay=$('#overlay'),menu=$('#menu'),label=$('#label');
ST_.forEach((it,i)=>{
  const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',it.nav||it.title);if(it.type==='sec')b.className='hd';b.innerHTML=`<span>${it.nav||it.title}</span>`;b.onclick=()=>goTo(i);dotsEl.appendChild(b);
  const li=document.createElement('li');li.className=it.type==='sec'?'hd':it.type==='pt'?'pt':'';
  li.innerHTML=`<button type="button"><b>${pad2(i+1)}</b>${it.nav||it.title}<small>${it.type==='sec'?SECS[it.sec-1].seg:''}</small></button>`;li.firstChild.onclick=()=>{closeMenu();setTimeout(()=>goTo(i),60)};toc.appendChild(li);
});
function openMenu(){overlay.classList.add('open');overlay.setAttribute('aria-hidden','false');menu.setAttribute('aria-expanded','true');lenis&&lenis.stop();document.documentElement.style.overflow=lenis?'':'hidden'}
function closeMenu(){overlay.classList.remove('open');overlay.setAttribute('aria-hidden','true');menu.setAttribute('aria-expanded','false');lenis&&lenis.start();document.documentElement.style.overflow=''}
menu.onclick=()=>overlay.classList.contains('open')?closeMenu():openMenu();
addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
let cur=0;
function goTo(i){const el=secs[i];if(!el)return;const dist=Math.abs(i-cur);
  if(lenis)lenis.scrollTo(el,{offset:0,duration:Math.min(3.4,1.3+dist*.2),easing:t=>1-Math.pow(1-t,4)});
  else el.scrollIntoView({behavior:'auto',block:'start'})}
$('#top').onclick=()=>goTo(0);

/* ---------- 平滑滚动：桌面 Lenis；触屏用原生惯性滚动，ScrollTrigger 直接读 scrollY ---------- */
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ignoreMobileResize:true});
gsap.config({force3D:true});
gsap.ticker.lagSmoothing(0);
let lenis=null;
if(!reduce&&!coarse&&window.Lenis){
  lenis=new Lenis({lerp:.09,wheelMultiplier:.95,smoothWheel:true,syncTouch:false});
  lenis.on('scroll',ScrollTrigger.update);
  gsap.ticker.add(t=>lenis.raf(t*1000));
  window.__lenis=lenis;
}

/* ---------- 场景：开/关、图片懒加载、视差 ---------- */
const sceneST=[];
const VH=()=>probe.offsetHeight||innerHeight;
function loadImgs(scene){$$('img[data-src]',scene).forEach(im=>{im.src=im.dataset.src;im.removeAttribute('data-src')})}
function loadFor(i){[i,i+1].forEach(j=>{const s=secs[j];if(s){loadImgs(s);const m=s.querySelector('.mapbox img[data-src]');m&&(m.src=m.dataset.src,m.removeAttribute('data-src'))}})}
secs.forEach((sec,i)=>{
  const scene=$('.scene',sec);
  if(!scene)return;
  ScrollTrigger.create({trigger:sec,start:'top bottom+=70%',end:'bottom top-=70%',onToggle:s=>{scene.classList.toggle('on',s.isActive);if(s.isActive)loadImgs(scene)}});
  /* 提前一屏就开始解码，滑到时图已在 */
  ScrollTrigger.create({trigger:sec,start:'top bottom+=160%',once:true,onEnter:()=>loadFor(i)});
  sceneST.push([scene,ScrollTrigger.create({trigger:sec,start:i===0?'top bottom':'top 72%',end:i===N-1?'bottom top-=99999':'bottom 28%',onToggle:s=>scene.classList.toggle('show',s.isActive)})]);
  if(reduce)return;
  /* 视差：只动 transform（y），每个场景 2 个合成组 */
  const gs=$$('.grp',scene);
  const tl=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:sec,start:i===0?'top top':'top bottom',end:'bottom top',scrub:SCRUB,invalidateOnRefresh:true}});
  gs.forEach(g=>{const d=+g.dataset.d;tl.fromTo(g,{y:()=>d*.2*VH()},{y:()=>-d*.2*VH(),duration:1},0)});
  const ib=$('.ibox',scene);
  if(ib)tl.fromTo(ib,{scale:1.02},{scale:1.1,duration:1},0);
});

/* ---------- 各场景的独立动画（均为 transform / opacity） ---------- */
const k=s=>`[data-k="${s}"]`;
const AV=(i,el)=>parseFloat(el.style.getPropertyValue('--a'))||1;
const ANIM={
 hero:(tl,q)=>{tl.fromTo(q(k('sun')),{scale:.85},{scale:1.5,duration:1},0).fromTo(q(k('breach')),{scale:.6,opacity:.35},{scale:1.5,opacity:1,duration:1},0)},
 p5:(tl,q)=>{tl.fromTo(q(k('cup')),{scale:.6,opacity:.2},{scale:1.4,opacity:AV,duration:.6},.2)},
 p6:(tl,q)=>{tl.fromTo(q(k('moon')),{scale:.8},{scale:1.25,duration:1},0)},
 s4:(tl,q)=>{tl.fromTo(q(k('sun')),{y:()=>VH()*.22,scale:.8},{y:0,scale:1.3,duration:.8},.08).fromTo(q(k('sunrays')),{opacity:0},{opacity:AV,duration:.5},.3)},
 p17:(tl,q)=>{tl.fromTo(q(k('sunrays')),{opacity:.02,scale:.7},{opacity:AV,scale:1.15,duration:.6},.15)},
 p18:(tl,q)=>{tl.fromTo(q(k('sunrays')),{opacity:.02,scale:.7},{opacity:AV,scale:1.15,duration:.6},.15)},
 p20:(tl,q)=>{tl.fromTo(q(k('door')),{opacity:0,scale:.6},{opacity:AV,scale:1.3,duration:.5},.3)},
 end:(tl,q)=>{tl.fromTo(q(k('sun')),{y:()=>VH()*.25,scale:.7},{y:0,scale:1.4,duration:.7},.18).fromTo(q(k('sunrays')),{opacity:0},{opacity:AV,duration:.5},.35)}
};
if(!reduce)secs.forEach((sec,i)=>{
  const it=ST_[i],scene=$('.scene',sec);
  const fn=ANIM[it.key];
  if(fn){const tl=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:sec,start:'top bottom',end:'bottom top',scrub:SCRUB,invalidateOnRefresh:true}});fn(tl,s=>$$(s,scene))}
});

/* ---------- 封面 ---------- */
(function hero(){
  if(reduce)return;const h=secs[0];
  const portrait=()=>matchMedia('(orientation:portrait),(max-width:700px)').matches;
  const tl=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:h,start:'top top',end:'bottom top',scrub:SCRUB,invalidateOnRefresh:true}});
  tl.to($('[data-k=tl]',h),{x:()=>portrait()?-innerWidth*.18:-innerWidth*.2,y:()=>portrait()?-innerHeight*.06:0,opacity:0,duration:.7},.03)
    .to($('[data-k=tr]',h),{x:()=>portrait()?innerWidth*.18:innerWidth*.2,y:()=>portrait()?innerHeight*.05:0,opacity:0,duration:.7},.03)
    .to($$('[data-k=fade]',h),{opacity:0,duration:.25},0);
})();

/* ---------- 文字显现 ---------- */
if(!reduce){
  secs.forEach((sec,i)=>{
    const it=ST_[i];
    if(it.type==='pt'){
      const t=$('.pt-title',sec),h2=$('h2 .crackw',t),crack=$('.crack',h2);
      if(crack)crack.remove();
      const cs=chars(h2);if(crack)h2.appendChild(crack);
      const tl=gsap.timeline({scrollTrigger:{trigger:t,start:'top 62%',toggleActions:'play none none reverse'}});
      tl.from($('.kick',t),{opacity:0,y:20,duration:.9,ease:'power2.out'},0).from(cs,{yPercent:80,opacity:0,stagger:.07,duration:1.3,ease:'power3.out'},.1)
        .from($('.ctx',t),{opacity:0,y:14,duration:1,ease:'power2.out'},.6);
      const em=$('.emblem',t);
      if(em){const sw=$(k('sword'),em),tw=$(k('trowel'),em);
        gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:t,start:'top 70%',end:'bottom 60%',scrub:SCRUB}})
          .fromTo(sw,{rotation:-95,opacity:0,y:30},{rotation:-38,opacity:1,y:0,duration:1},0).fromTo(tw,{rotation:95,opacity:0,y:30},{rotation:38,opacity:1,y:0,duration:1},0)}
      if(crack){const mid=Math.ceil(cs.length/2);
        gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:t,start:'top 55%',end:'bottom 45%',scrub:SCRUB}})
          .fromTo(cs.slice(0,mid),{x:0},{x:()=>-Math.min(26,innerWidth*.03),duration:1},0).fromTo(cs.slice(mid),{x:0},{x:()=>Math.min(26,innerWidth*.03),duration:1},0)
          .fromTo(crack,{opacity:0},{opacity:1,duration:.5},.1)}
      $$('.vrow',sec).forEach(r=>{
        const c=$('.vc',r),vt=$('.vt',r),vc=segs(vt);
        gsap.from(c,{y:56,opacity:0,duration:1.15,ease:'power3.out',scrollTrigger:{trigger:c,start:'top 90%',toggleActions:'play none none reverse'}});
        gsap.fromTo(vc,{opacity:.14},{opacity:1,stagger:.6,duration:1,ease:'none',scrollTrigger:{trigger:vt,start:'top 84%',end:'bottom 50%',scrub:SCRUB}});
        const sun=$(k('sun'),r);
        if(sun)gsap.fromTo(sun,{x:0},{x:()=>sun.parentNode.offsetWidth,duration:1,ease:'none',scrollTrigger:{trigger:vt,start:'top 84%',end:'bottom 50%',scrub:SCRUB,invalidateOnRefresh:true}});
      });
    }else if(it.type==='sec'||it.type==='end'){
      const pin=$('.pin',sec),wall=$('.swall',sec),stones=$$('i[data-o],.gate',wall);
      const isEnd=it.type==='end';
      /* 标题 */
      if(!isEnd){
        const cs=$$('.ln',pin).flatMap(l=>chars(l));
        gsap.timeline({scrollTrigger:{trigger:sec,start:'top 60%',toggleActions:'play none none reverse'}})
          .from($(k('seg'),pin),{opacity:0,y:20,duration:.9,ease:'power2.out'},0).from(cs,{yPercent:70,opacity:0,stagger:.06,duration:1.2,ease:'power3.out'},.1).from($(k('rule'),pin),{scaleX:0,opacity:0,duration:1,ease:'power2.out'},.6);
      }
      /* 石头一块块落下：中间的“破口”最后被堵上 */
      const tl=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:sec,start:isEnd?'top 10%':'top 30%',end:isEnd?'top -95%':'top -88%',scrub:SCRUB,invalidateOnRefresh:true}});
      const D=.62;
      stones.forEach(s=>{const o=+s.dataset.o||1.1;
        tl.fromTo(s,{y:()=>-VH()*.5-rnd()*VH()*.2,opacity:0,rotation:(rnd()-.5)*50},{y:0,opacity:1,rotation:0,duration:.36,ease:'power2.in'},o*D)});
      if(isEnd){
        const gap=()=>Math.min(innerWidth*.2,200),cg=()=>(parseFloat(getComputedStyle($('h2',pin)).columnGap)||0)/2;
        tl.fromTo($(k('tl'),pin),{x:()=>-gap()},{x:()=>cg(),duration:.5},.3).fromTo($(k('tr'),pin),{x:()=>gap()},{x:()=>-cg(),duration:.5},.3)
          .fromTo($(k('seg'),pin),{opacity:0,y:20},{opacity:1,y:0,duration:.2},0).fromTo($(k('sub'),pin),{opacity:0},{opacity:1,duration:.2},.7);
      }
    }else if(it.type==='map'){
      /* 路线随滚动画出（画在小画布上，仅此区域在视口内时才重绘） */
      const wrap=sec,cvR=$('.route',sec),chip=$('.route-chip .bar i',sec),mb=$('.mapbox',sec);
      gsap.fromTo(mb,{y:60,opacity:0,scale:.96},{y:0,opacity:1,scale:1,duration:1.2,ease:'power3.out',scrollTrigger:{trigger:wrap,start:'top 55%',toggleActions:'play none none reverse'}});
      gsap.from($$('.mtxt>*',sec),{y:24,opacity:0,stagger:.12,duration:1,ease:'power2.out',scrollTrigger:{trigger:wrap,start:'top 55%',toggleActions:'play none none reverse'}});
      ScrollTrigger.create({trigger:wrap,start:'top 25%',end:'bottom bottom',scrub:true,onUpdate:s=>{routeP=cl((s.progress-.04)/.84);gsap.set(chip,{scaleX:routeP})},onToggle:s=>{routeOn=s.isActive}});
    }
  });
}

/* ---------- 路线画布 ---------- */
let routeP=reduce?1:0,routeOn=false,routeDrawn=-1;
const RT=window.ROUTE,rcv=$('.route'),rx=rcv.getContext('2d');
const RL=[0];for(let i=1;i<RT.length;i++)RL.push(RL[i-1]+Math.hypot(RT[i][0]-RT[i-1][0],RT[i][1]-RT[i-1][1]));
const RTOT=RL[RL.length-1];
function drawRoute(t){
  const s=rcv.width/1450,w=rcv.width,h=rcv.height;rx.clearRect(0,0,w,h);
  const upto=t*RTOT;let n=1;while(n<RL.length&&RL[n]<=upto)n++;
  const A=RT[0];
  /* 起点（书珊）：脉冲环 */
  rx.lineWidth=3*s;rx.strokeStyle='rgba(133,55,40,.55)';const pr=(1+((performance.now()/900)%1)*2.2)*13*s;rx.globalAlpha=1-((performance.now()/900)%1);rx.beginPath();rx.arc(A[0]*s,A[1]*s,pr,0,6.283);rx.stroke();rx.globalAlpha=1;
  if(t<=0)return;
  rx.lineCap='round';rx.lineJoin='round';
  rx.beginPath();rx.moveTo(A[0]*s,A[1]*s);for(let i=1;i<n;i++)rx.lineTo(RT[i][0]*s,RT[i][1]*s);
  let hx=RT[n-1][0],hy=RT[n-1][1];
  if(n<RL.length){const f=(upto-RL[n-1])/(RL[n]-RL[n-1]);hx=lerp(RT[n-1][0],RT[n][0],f);hy=lerp(RT[n-1][1],RT[n][1],f);rx.lineTo(hx*s,hy*s)}
  rx.setLineDash([]);rx.strokeStyle='rgba(255,236,190,.9)';rx.lineWidth=13*s;rx.stroke();
  rx.setLineDash([24*s,15*s]);rx.strokeStyle='#853728';rx.lineWidth=7*s;rx.stroke();rx.setLineDash([]);
  /* 光点 */
  const g=rx.createRadialGradient(hx*s,hy*s,0,hx*s,hy*s,46*s);g.addColorStop(0,'rgba(255,248,214,1)');g.addColorStop(.3,'rgba(255,210,110,.85)');g.addColorStop(1,'rgba(255,190,80,0)');
  rx.fillStyle=g;rx.beginPath();rx.arc(hx*s,hy*s,46*s,0,6.283);rx.fill();
  /* 到达耶路撒冷：扩散金环 */
  if(t>=.985){const L=RT[RT.length-1],ph=((performance.now()/1100)%1);rx.strokeStyle='rgba(218,182,113,'+(1-ph)+')';rx.lineWidth=5*s;rx.beginPath();rx.arc(L[0]*s,L[1]*s,(14+ph*60)*s,0,6.283);rx.stroke()}
}

/* ---------- 色温 / 雾 / 粒子 / 进度 / 石墙 ---------- */
const rgb=h=>{h=h.replace('#','');return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]};
const lum=c=>.299*c[0]+.587*c[1]+.114*c[2];
const PAL=ST_.map(it=>({top:rgb(it.pal.top),bot:rgb(it.pal.bot),fog:rgb(it.pal.fog),acc:rgb(it.pal.acc),fg:rgb(it.pal.fg),dark:lum(rgb(it.pal.top))<110}));
PAL.forEach(p=>{p.pc=p.dark?p.acc:[201,150,47]});
const MODES=ST_.map(it=>it.mode);
const MP={dust:{n:.55,vx:6,vy:-5,size:3.2,a:.6,tw:.4},motes:{n:.8,vx:4,vy:-16,size:3.6,a:.75,tw:.6},stars:{n:.75,vx:0,vy:-2,size:3,a:.95,tw:.9},
 sparkle:{n:.7,vx:8,vy:-4,size:2.8,a:.9,tw:.9},embers:{n:.9,vx:8,vy:-34,size:3.2,a:.95,tw:.7},ash:{n:.7,vx:-8,vy:20,size:3,a:.55,tw:.2},sparks:{n:1,vx:10,vy:-60,size:3.8,a:1,tw:.5}};
const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const css=c=>`rgb(${c[0]|0},${c[1]|0},${c[2]|0})`;
const bg=$('#bg'),bgx=bg.getContext('2d'),fogCv=$$('#fogs canvas'),prog=$('#progress i'),themeMeta=$('meta[name=theme-color]');
let tops=[],docH=1,lastKey='',curIdx=-1;
function paintBg(top,bot){const g=bgx.createLinearGradient(0,0,0,128);g.addColorStop(0,css(top));g.addColorStop(1,css(bot));bgx.fillStyle=g;bgx.fillRect(0,0,2,128)}
function paintFog(f){const rg=`${f[0]|0},${f[1]|0},${f[2]|0}`;fogCv.forEach(c=>{const x=c.getContext('2d'),w=c.width,h=c.height;x.clearRect(0,0,w,h);[[.28,.58,.38,.5,.5],[.72,.42,.34,.46,.42],[.5,.7,.26,.4,.36]].forEach(b=>{x.save();x.translate(b[0]*w,b[1]*h);x.scale(b[2]*w*1.4,b[3]*h*1.4);const g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(${rg},${b[4]})`);g.addColorStop(1,`rgba(${rg},0)`);x.fillStyle=g;x.fillRect(-1,-1,2,2);x.restore()})})}
/* 场景里的光晕/光芒/雾：一次性画进小 canvas，由 GPU 放大 */
function paintCv(el){
  const t=el.dataset.cv,x=el.getContext('2d'),w=el.width,h=el.height,c=rgb(el.dataset.c),rg=c.join(','),rgba=a=>`rgba(${rg},${a})`;
  x.clearRect(0,0,w,h);
  const blob=(cx,cy,rx,ry,stop,col)=>{x.save();x.translate(cx,cy);x.scale(rx,ry);const g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(stop,col.replace(/[\d.]+\)$/,'0)'));g.addColorStop(1,col.replace(/[\d.]+\)$/,'0)'));x.fillStyle=g;x.fillRect(-1,-1,2,2);x.restore()};
  if(t==='glow'){const g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,rgba(1));g.addColorStop(.35,rgba(.55));g.addColorStop(.7,rgba(.14));g.addColorStop(1,rgba(0));x.fillStyle=g;x.fillRect(0,0,w,h)}
  else if(t==='veil'){x.save();x.translate(w/2,h/2);x.scale(w/2,h/2);const g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,rgba(.92));g.addColorStop(.5,rgba(.8));g.addColorStop(.8,rgba(.32));g.addColorStop(1,rgba(0));x.fillStyle=g;x.fillRect(-1,-1,2,2);x.restore()}
  else if(t==='fogband'){blob(w*.3,h*.55,w*.34,h*.5,1,rgba(.9));blob(w*.72,h*.5,w*.32,h*.46,1,rgba(.8))}
  else if(t==='torch'){const g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,240,200,1)');g.addColorStop(.3,rgba(.95));g.addColorStop(1,rgba(0));x.fillStyle=g;x.fillRect(0,0,w,h)}
  else if(t==='rays'){const r=w/2;x.translate(r,r);x.fillStyle=rgba(1);const wedge=(a0,wd)=>{x.beginPath();x.moveTo(0,0);x.arc(0,0,r,a0*Math.PI/180,(a0+wd)*Math.PI/180);x.closePath();x.fill()};
    for(let a=0;a<360;a+=7)wedge(a,1.1);for(let a=2;a<360;a+=19)wedge(a,2.2);
    x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='destination-in';const g=x.createRadialGradient(r,r,0,r,r,r);g.addColorStop(0,'#000');g.addColorStop(.06,'#000');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,w,w);x.globalCompositeOperation='source-over'}
}
function paintAll(){$$('canvas.cvx').forEach(paintCv);if(coarse){$('#vignette').style.display='none';return}(function(){const v=$('#vignette'),x=v.getContext('2d'),g=x.createRadialGradient(64,59,0,64,59,92);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.52,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(40,16,8,.22)');x.fillStyle=g;x.fillRect(0,0,128,128)})()}
function calc(){tops=secs.map(s=>s.getBoundingClientRect().top+scrollY);docH=document.documentElement.scrollHeight}
ScrollTrigger.addEventListener('refresh',calc);

/* —— 石墙进度条（底部）：残垣 → 一块块补上 → 城墙完工 → 安上门扇 —— */
const wcv=$('#wall'),wx=wcv.getContext('2d');
let WS=[],WM=0,wW=0,wH=0,wD=1,wFilled=-1,wGlow=0,wDirty=true;
function buildWall(){
  const dpr=Math.min(devicePixelRatio||1,2);wW=wcv.clientWidth;wH=wcv.clientHeight;if(!wW||!wH)return;
  wD=dpr;wcv.width=Math.round(wW*dpr);wcv.height=Math.round(wH*dpr);wx.setTransform(dpr,0,0,dpr,0,0);
  const rows=Math.max(3,Math.round(wH/(coarse?11:12)));const ch=wH/rows;
  WS=[];let sd=11;const r=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646};
  for(let row=0;row<rows;row++){
    let x=-r()*30;const fromBottom=rows-1-row;
    while(x<wW){
      const w=(coarse?22:28)+r()*(coarse?22:30);
      /* 残垣：越靠近墙底留下越多；顶部只剩零星几块 */
      WS.push({x:x,y:row*ch,w:w-1.5,h:ch-1.5,pre:fromBottom===0?r()<.78:r()<(.55-fromBottom*.14),key:r()+fromBottom*.16,t0:-1,rank:-1,shade:.82+r()*.18});
      x+=w;
    }
  }
  const todo=WS.filter(s=>!s.pre).sort((a,b)=>a.key-b.key);todo.forEach((s,i)=>s.rank=i);WM=todo.length;wFilled=-1;wDirty=true;
}
function drawWall(p,now){
  const f=cl(p/.975),n=f>=1?WM:Math.floor(f*WM);
  const changed=n!==wFilled;
  if(changed){const lo=Math.min(n,wFilled<0?n:wFilled),hi=Math.max(n,wFilled<0?n:wFilled);if(wFilled>=0&&hi-lo<40)WS.forEach(s=>{if(s.rank>=lo&&s.rank<hi&&n>wFilled)s.t0=now});wFilled=n;wDirty=true;wGlow=now+950}
  if(!wDirty&&now>wGlow)return;
  wDirty=false;
  wx.clearRect(0,0,wW,wH);
  const done=n>=WM&&f>=1;
  WS.forEach(s=>{
    const on=s.pre||s.rank<n;if(!on)return;
    let a=0;if(s.t0>0){a=cl(1-(now-s.t0)/900)}
    const bR=118*s.shade,bG=62*s.shade,bB=44*s.shade;
    wx.fillStyle=a>0?`rgb(${lerp(bR,232,a)|0},${lerp(bG,186,a)|0},${lerp(bB,96,a)|0})`:`rgb(${bR|0},${bG|0},${bB|0})`;
    wx.fillRect(s.x,s.y,s.w,s.h);
    wx.fillStyle='rgba(240,214,160,.2)';wx.fillRect(s.x,s.y,s.w,1);
    if(done){wx.fillStyle='rgba(255,222,140,.10)';wx.fillRect(s.x,s.y,s.w,s.h)}
  });
  if(done){
    wx.fillStyle='rgba(255,226,150,.95)';wx.fillRect(0,0,wW,2);
    const gw=Math.min(40,wW*.06),gx=wW/2-gw/2;
    wx.fillStyle='#2a130b';wx.beginPath();wx.moveTo(gx,wH);wx.lineTo(gx,wH*.42);wx.arc(wW/2,wH*.42,gw/2,Math.PI,0);wx.lineTo(gx+gw,wH);wx.closePath();wx.fill();
    wx.strokeStyle='#DAB671';wx.lineWidth=1.6;wx.stroke();
  }
}

/* 粒子 */
const cv=$('#fx'),ctx=cv.getContext('2d');let cw=0,ch=0,dpr=1;
function sizeCv(force){const w=innerWidth,h=innerHeight;if(!force&&w===cw&&Math.abs(h-ch)<140)return;cw=w;ch=h;dpr=coarse?.5:1;cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
sizeCv(true);
let rzT=0;addEventListener('resize',()=>{sizeCv(false);clearTimeout(rzT);rzT=setTimeout(()=>{buildWall()},200)});
const NP=coarse?36:(innerWidth<700?60:120);const P=Array.from({length:NP},()=>({x:Math.random(),y:Math.random(),r1:Math.random(),r2:Math.random(),r3:Math.random(),r4:Math.random(),ph:Math.random()*6.28}));
const sp=document.createElement('canvas');sp.width=sp.height=64;let spKey='';
function mkSprite(c){const key=(c[0]>>3)+','+(c[1]>>3)+','+(c[2]>>3);if(key===spKey)return;spKey=key;const g=sp.getContext('2d'),rgbs=`${c[0]|0},${c[1]|0},${c[2]|0}`;g.clearRect(0,0,64,64);const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.16,`rgba(${rgbs},.95)`);gr.addColorStop(.5,`rgba(${rgbs},.26)`);gr.addColorStop(1,`rgba(${rgbs},0)`);g.fillStyle=gr;g.fillRect(0,0,64,64)}
let mode=MP.dust,accC=PAL[0].pc,time=0,last=performance.now(),mapSeen=false;
function updateState(){
  const vh=innerHeight,y=window.scrollY,yc=y+vh*.5,w=vh*.4;let idx=0;
  for(let j=0;j<tops.length;j++)if(tops[j]<=yc)idx=j;
  let a=idx,b=idx,t=0;
  if(idx<N-1&&yc>tops[idx+1]-w){a=idx;b=idx+1;t=(yc-(tops[idx+1]-w))/(2*w)}
  else if(idx>0&&yc<tops[idx]+w){a=idx-1;b=idx;t=(yc-(tops[idx]-w))/(2*w)}
  t=sm(cl(t));
  const key=a+'_'+b+'_'+Math.round(t*200);
  if(key!==lastKey){lastKey=key;
    const A=PAL[a],B=PAL[b],top=mix(A.top,B.top,t),bot=mix(A.bot,B.bot,t);
    paintBg(top,bot);paintFog(mix(A.fog,B.fog,t));
    ui.style.setProperty('--navfg',css(mix(A.fg,B.fg,t)));accC=mix(A.pc,B.pc,t);
    const ma=MP[MODES[a]],mb=MP[MODES[b]];mode={};for(const q in ma)mode[q]=lerp(ma[q],mb[q],t);
    if(themeMeta)themeMeta.setAttribute('content',css(top));
  }
  const ci=t>.5?b:a;
  if(ci!==curIdx){curIdx=ci;cur=ci;$$('button',dotsEl).forEach((d,j)=>d.classList.toggle('on',j===ci));$$('button',toc).forEach((d,j)=>d.classList.toggle('on',j===ci));
    const it=ST_[ci];label.innerHTML=`<b>${pad2(ci+1)}</b><span>${it.title}</span>${it.sec?`<small>${SECS[it.sec-1].seg}</small>`:''}`}
  const pr=cl(y/Math.max(1,docH-vh));
  prog.style.transform=`scaleX(${pr.toFixed(4)})`;
  return pr;
}
let lastDraw=0,lastSY=0;
function draw(now){
  const pr=updateState();
  if(document.hidden)return;
  if(coarse&&now-lastDraw<30)return;
  lastDraw=now;
  if(wW)drawWall(pr,now);
  if(routeOn||routeDrawn!==routeP){if(routeOn||Math.abs(routeDrawn-routeP)>1e-4){drawRoute(routeP);routeDrawn=routeP}}
  const sy=window.scrollY,fast=Math.abs(sy-lastSY)>44;lastSY=sy;
  if(coarse&&fast){last=now;return}
  const dt=reduce?0:Math.min(.07,(now-last)/1000);last=now;time+=dt;
  mkSprite(accC);ctx.clearRect(0,0,cw,ch);
  const cnt=mode.n*NP;
  for(let i=0;i<NP;i++){
    const p=P[i];const vis=cl((cnt-i)/6);if(vis<=0)continue;
    p.x+=((mode.vx*(.4+p.r1)+Math.sin(time*.5+p.ph)*5)*dt)/cw;p.y+=(mode.vy*(.4+p.r2)*dt)/ch;
    if(p.x>1.03)p.x=-.03;else if(p.x<-.03)p.x=1.03;if(p.y>1.03){p.y=-.03;p.x=Math.random()}else if(p.y<-.03){p.y=1.03;p.x=Math.random()}
    const tw=1-mode.tw+mode.tw*(.5+.5*Math.sin(time*(.8+p.r3*2.4)+p.ph));
    ctx.globalAlpha=mode.a*tw*vis*(.45+.55*p.r4);const s=mode.size*(.7+p.r4*1.1)*5;ctx.drawImage(sp,p.x*cw-s/2,p.y*ch-s/2,s,s);
  }
  ctx.globalAlpha=1;
}
gsap.ticker.add(()=>draw(performance.now()));

/* ---------- 启动 ---------- */
function start(){
  paintAll();buildWall();calc();ScrollTrigger.refresh();calc();sceneST.forEach(([sc,st])=>sc.classList.toggle('show',st.isActive));
  const m=location.hash.match(/#s-(\d+)/);if(m&&secs[+m[1]]){const el=secs[+m[1]];if(lenis)lenis.scrollTo(el,{immediate:true});else el.scrollIntoView()}
  setTimeout(()=>{$('#intro').classList.add('done');
    if(!reduce)gsap.from($$('.hero h1 span'),{opacity:0,y:30,duration:2,stagger:.25,ease:'power3.out',delay:.1});
  },reduce?100:900);
}
const ready=document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve();
Promise.race([ready,new Promise(r=>setTimeout(r,1500))]).then(()=>{requestAnimationFrame(start)});
window.addEventListener('load',()=>{ScrollTrigger.refresh()});
})();
