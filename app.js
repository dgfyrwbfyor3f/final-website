'use strict';
// Original footage by FRAMEBYVANSH. Preview MP4s and full-HD playback are separate.
const projects = [
 {key:'culture',genre:'Culture',title:'RITUALS.',desc:'A cinematic glimpse of Banaras and its living traditions.',full:'culture-full.mp4'},
 {key:'urban',genre:'Urban cinematography',title:'NOCTURNE.',desc:'Jagatpura after dark — a different perspective on modern Jaipur.',full:'urban-full.mp4'},
 {key:'heritage',genre:'Heritage',title:'TIMELESS.',desc:'Hawa Mahal, an iconic face of Jaipur, seen through a cinematic lens.',full:'heritage-full.mp4'},
 {key:'property',genre:'Real estate',title:'SPACES.',desc:'A visual exploration of architectural space and perspective.',full:'property-full.mp4'},
 {key:'event',genre:'Events & weddings',title:'CELEBRATION.',desc:'A cinematic aerial view of a varmala celebration and fireworks.',full:'event-full.mp4'}
];
const $=id=>document.getElementById(id), n=projects.length, mod=(x,m)=>((x%m)+m)%m;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const rail=$('rail'), gallery=$('gallery'), film=$('filmDialog'), filmVideo=$('filmVideo');
let page='home', pos=2, target=2, vel=0, frame=0, last=0, drag=null, active=-1, suppressClick=false, hover=0, hoverTarget=0, settling=false;
function asset(p,extension){return 'assets/'+p.key+'.'+extension}
function videoFor(p){const v=document.createElement('video');v.src=asset(p,'mp4');v.poster=asset(p,'jpg');v.loop=true;v.muted=true;v.playsInline=true;v.preload='none';v.setAttribute('aria-hidden','true');return v}
const cards=projects.map((p,i)=>{
 const el=document.createElement('button');el.type='button';el.className='tile';el.setAttribute('aria-label','Select '+p.title);const video=videoFor(p);el.append(video);
 const label=document.createElement('div');label.className='tile-label';label.innerHTML='<span>'+p.genre+'</span><b>FILM</b>';el.append(label);rail.append(el);
 el.addEventListener('click',()=>{if(suppressClick)return;const diff=wrap(i-target);if(Math.abs(diff)<.1)openFilm(i);else select(target+diff,true)});return {el,video};
});
function wrap(d){return mod(d+n/2,n)-n/2}
function galleryGeometry(){
 const w=gallery.clientWidth,h=gallery.clientHeight;
 if(!w||!h)return null;
 const mobile=w<=700;
 const tileW=Math.max(1,Math.min(mobile?w*.46:w*.18,h*.83*9/16,mobile?220:250));
 const tileH=tileW*16/9;
 // Five readable portrait cards fit on desktop; phones prioritize the selected clip.
 const step=mobile?Math.min(w*.37,tileW*.95):Math.min(tileW*1.15,(w-tileW*1.18)/4.6);
 return {w,h,tileW,tileH,step:Math.max(1,step)};
}
function spacing(){return galleryGeometry()?.step||1}
function render(){
 const g=galleryGeometry();if(!g)return;
 const {w,h,tileW,tileH,step}=g;
 cards.forEach(({el},i)=>{
  const d=wrap(i-pos-hover), a=Math.abs(d), scale=1-.09*a, y=Math.min(42,a*a*h*.018);
  el.style.width=tileW+'px';el.style.height=tileH+'px';
  // The card itself keeps the video's native 9:16 shape, including the side cards.
  el.style.transform='translate(-50%,-50%) translate3d('+(d*step)+'px,'+y+'px,'+(-a*30)+'px) rotateZ('+(d*5)+'deg) rotateY('+(-d*11+hover*6)+'deg) scale('+scale+')';
  el.style.zIndex=String(20-Math.round(a*5));
  el.style.opacity=String(Math.max(0,1-Math.max(0,a-.8)*.065-Math.pow(Math.max(0,a-2),1.2)*2.05));
  el.style.filter='brightness('+Math.max(.84,1-a*.065)+') blur('+Math.min(2.1,Math.abs(vel)*.21*(.6+a*.24))+'px)';
 });
}
function setActive(i){
 i=mod(i,n);if(i===active)return;active=i;const p=projects[i];$('currentGenre').textContent=p.genre;$('currentTitle').textContent=p.title;$('counter').textContent=String(i+1).padStart(2,'0')+' / '+String(n).padStart(2,'0');
 cards.forEach(({el,video},k)=>{el.classList.toggle('selected',k===i);el.setAttribute('aria-pressed',String(k===i));if(k===i&&page==='home'&&!film.open){video.play().catch(()=>{});}else video.pause()});
}
// Quiet, gesture-triggered mechanical sound effects. No soundtrack or external media.
let soundOn=true, audioCtx=null, noiseBuffer=null, lastSound=-Infinity;
function unlockAudio(){
 if(!soundOn)return;
 try{
  if(!audioCtx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audioCtx=new AC();noiseBuffer=audioCtx.createBuffer(1,Math.ceil(audioCtx.sampleRate*.28),audioCtx.sampleRate);const samples=noiseBuffer.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;}
  if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
 }catch{}
}
function fx(type){
 if(!soundOn||!audioCtx||audioCtx.state!=='running'||!noiseBuffer)return;
 const now=audioCtx.currentTime;if(type==='detent'&&now-lastSound<.075)return;lastSound=now;
 const src=audioCtx.createBufferSource(), filter=audioCtx.createBiquadFilter(), gain=audioCtx.createGain();
 const dur=type==='release'?.16:type==='grab'?.10:.045;
 const peak=type==='release'?.095:type==='grab'?.055:.075;
 src.buffer=noiseBuffer;filter.type='bandpass';filter.Q.value=type==='detent'?.75:.5;
 filter.frequency.setValueAtTime(type==='release'?1600:type==='grab'?720:2100,now);filter.frequency.exponentialRampToValueAtTime(type==='release'?410:type==='grab'?1350:520,now+dur);
 gain.gain.setValueAtTime(.0001,now);gain.gain.linearRampToValueAtTime(peak,now+.012);gain.gain.exponentialRampToValueAtTime(.0001,now+dur);
 src.connect(filter).connect(gain).connect(audioCtx.destination);src.start(now);src.stop(now+dur+.01);
}
$('soundSwitch').onclick=()=>{soundOn=!soundOn;$('soundSwitch').textContent=soundOn?'SOUND ON':'SOUND OFF';$('soundSwitch').setAttribute('aria-pressed',String(soundOn));if(soundOn){unlockAudio();fx('detent')}};
function startFrame(){if(!frame){last=0;frame=requestAnimationFrame(tick)}}
function select(t,withSound=false){
 const previous=target;target=Math.round(t);setActive(target);hoverTarget=0;
 if(withSound&&target!==previous){unlockAudio();fx('release');settling=true}
 if(reduced.matches){pos=target;vel=0;hover=0;render();if(settling){fx('detent');settling=false}return}
 startFrame();
}
function tick(now){
 const dt=Math.min((now-(last||now-16.7))/1000,.032);last=now;
 if(drag){frame=0;return}
 // An underdamped spring lets the dragged card coast, overshoot and recoil.
 vel+=(target-pos)*170*dt;vel*=Math.exp(-13*dt);pos+=vel*dt;
 hover+=(hoverTarget-hover)*(1-Math.exp(-11*dt));render();
 const settled=Math.abs(target-pos)<.0007&&Math.abs(vel)<.012;
 if(settled){pos=target;vel=0;if(settling){fx('detent');settling=false}}
 if(settled&&Math.abs(hoverTarget-hover)<.001){hover=hoverTarget;render();frame=0;if(Math.abs(pos)>1000){pos=mod(pos,n);target=pos}return}
 frame=requestAnimationFrame(tick);
}
$('watch').onclick=()=>openFilm(active);
gallery.addEventListener('pointerdown',e=>{
 if(e.button!==0||!e.isPrimary)return;unlockAudio();
 // Preserve the card's current onscreen position if a hover preview is in progress.
 pos+=hover;hover=hoverTarget=0;
 drag={id:e.pointerId,x:e.clientX,start:pos,lastX:e.clientX,lastT:performance.now(),moved:false,speed:0,detent:Math.round(pos)};
 vel=0;settling=false;if(frame)cancelAnimationFrame(frame);frame=0;gallery.classList.add('dragging');
});
gallery.addEventListener('pointermove',e=>{
 if(!drag){
  if(e.pointerType==='mouse'&&!reduced.matches){const r=gallery.getBoundingClientRect();hoverTarget=-Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(r.width/2)))*.20;startFrame()}
  return;
 }
 if(e.pointerId!==drag.id)return;
 const delta=e.clientX-drag.x;
 if(Math.abs(delta)>5&&!drag.moved){drag.moved=true;gallery.setPointerCapture(e.pointerId);fx('grab')}
 if(!drag.moved)return;
 const now=performance.now(),dt=Math.max(8,now-drag.lastT);drag.speed=drag.speed*.35+(e.clientX-drag.lastX)/dt*.65;drag.lastX=e.clientX;drag.lastT=now;
 pos=drag.start-delta/spacing();vel=-drag.speed*2;
 const detent=Math.round(pos);if(detent!==drag.detent){drag.detent=detent;setActive(detent);fx('detent')}
 render();
});
gallery.addEventListener('pointerleave',()=>{if(!drag){hoverTarget=0;startFrame()}});
function endDrag(e){
 if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;gallery.classList.remove('dragging');
 if(d.moved){
  suppressClick=true;setTimeout(()=>suppressClick=false,200);
  const inertia=performance.now()-d.lastT<100?Math.max(-.65,Math.min(.65,-d.speed*.30)):0;
  let dest=Math.round(pos+inertia);
  if(dest===Math.round(d.start)&&Math.abs(e.clientX-d.x)>spacing()*.32)dest=Math.round(d.start)+(e.clientX<d.x?1:-1);
  if(reduced.matches){vel=0}
  fx('release');settling=true;select(dest);
 }else select(target);
}
window.addEventListener('pointerup',endDrag);
gallery.addEventListener('pointercancel',e=>{if(drag&&e.pointerId===drag.id){drag=null;gallery.classList.remove('dragging');select(Math.round(pos))}});
gallery.addEventListener('lostpointercapture',e=>{if(drag&&e.pointerId===drag.id){drag=null;gallery.classList.remove('dragging');select(Math.round(pos))}});
document.addEventListener('keydown',e=>{if(page!=='home'||film.open||e.target.matches('input,textarea,select'))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();select(target+(e.key==='ArrowRight'?1:-1),true)}});
new ResizeObserver(render).observe(gallery);
function openFilm(i){const p=projects[mod(i,n)];$('filmGenre').textContent=p.genre+' · FRAMEBYVANSH';$('filmTitle').textContent=p.title;$('filmDesc').textContent=p.desc;$('credit').textContent='Filmed by Vansh Agrawal';filmVideo.poster=asset(p,'jpg');filmVideo.src='assets/'+p.full;cards.forEach(c=>c.video.pause());film.showModal();filmVideo.play().catch(()=>{});}
$('closeFilm').onclick=()=>film.close();film.addEventListener('click',e=>{if(e.target===film)film.close()});film.addEventListener('close',()=>{filmVideo.pause();filmVideo.removeAttribute('src');filmVideo.load();if(page==='home')cards[active]?.video.play().catch(()=>{})});
// Finished edits — independent of the five-shot homepage carousel.
const workProjects = [
 {key:'banaras',title:'BANARAS.',genre:'Travel & culture',desc:'A film capturing the rituals, riverfront and atmosphere of Banaras.',format:'landscape',duration:'0:27'},
 {key:'life-in-motion',title:'LIFE IN MOTION.',genre:'Visual storytelling',desc:'A cinematic edit of everyday moments, street life and the details in between.',format:'landscape',duration:'0:31'},
 {key:'the-taj',title:'THE TAJ.',genre:'Travel & culture',desc:'An intimate cinematic perspective on the Taj Mahal and its architecture.',format:'portrait',duration:'0:20'},
 {key:'above-the-hills',title:'ABOVE THE HILLS.',genre:'Aerial cinematography',desc:'Hills, lakes and changing light, captured from above.',format:'portrait',duration:'0:15'},
 {key:'from-above',title:'FROM ABOVE.',genre:'Aerial cinematography',desc:'Aerial perspectives of the city and its surrounding landscapes, from daylight into night.',format:'portrait',duration:'0:29'},
 {key:'city-after-dark',title:'CITY AFTER DARK.',genre:'Aerial cinematography',desc:'A night-time aerial film tracing illuminated roads, buildings and the city skyline.',format:'portrait',duration:'0:15'}
];
const workAsset=(p,suffix)=>'assets/work/'+p.key+suffix;
function openWorkFilm(p){
 document.querySelectorAll('#work .project video').forEach(v=>v.pause());
 $('filmGenre').textContent=p.genre+' · FRAMEBYVANSH';
 $('filmTitle').textContent=p.title;$('filmDesc').textContent=p.desc;
 $('credit').textContent='Filmed & edited by Vansh Agrawal';
 filmVideo.poster=workAsset(p,'.jpg');filmVideo.src=workAsset(p,'-full.mp4');
 filmVideo.muted=false;film.showModal();filmVideo.play().catch(()=>{});
}
const filters=$('filters'),grid=$('projectGrid');
function renderProjects(filter='All'){
 grid.querySelectorAll('video').forEach(v=>{v.pause();v.removeAttribute('src');v.load()});
 grid.replaceChildren();
 workProjects.filter(p=>filter==='All'||filter===p.genre).forEach(p=>{
  const b=document.createElement('button');b.type='button';b.className='project work-film '+p.format;
  b.setAttribute('aria-label','Play '+p.title+' — '+p.duration);
  const media=document.createElement('div');media.className='project-media';
  const v=document.createElement('video');v.src=workAsset(p,'-preview.mp4');v.poster=workAsset(p,'.jpg');
  v.muted=true;v.loop=true;v.playsInline=true;v.preload='none';v.setAttribute('aria-hidden','true');
  media.append(v);
  const play=document.createElement('span');play.className='work-play';play.textContent='▶';play.setAttribute('aria-hidden','true');media.append(play);
  const duration=document.createElement('span');duration.className='work-duration';duration.textContent=p.duration;media.append(duration);
  const info=document.createElement('div');info.className='project-info';
  const text=document.createElement('div'),genre=document.createElement('span'),title=document.createElement('h2');
  genre.textContent=p.genre.toUpperCase();title.textContent=p.title;text.append(genre,title);info.append(text);
  b.append(media,info);
  const preview=()=>{if(!film.open&&!reduced.matches)v.play().catch(()=>{})};
  b.onpointerenter=e=>{if(e.pointerType!=='touch')preview()};b.onpointerleave=()=>v.pause();
  b.onfocus=preview;b.onblur=()=>v.pause();b.onclick=()=>openWorkFilm(p);grid.append(b);
 });
}
['All',...new Set(workProjects.map(p=>p.genre))].forEach((label,i)=>{
 const b=document.createElement('button');b.type='button';b.textContent=label;
 b.classList.toggle('active',i===0);b.setAttribute('aria-pressed',String(i===0));
 b.onclick=()=>{[...filters.children].forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))});renderProjects(label)};
 filters.append(b);
});renderProjects();
const serviceEntries=[
 {genre:'Cinematic filmmaking',key:'culture',desc:'End-to-end visual storytelling — from planning the shoot and capturing cinematic footage to shaping a finished film. Built around the mood, rhythm and purpose of your story.',deliverables:['Cinematic short films','Travel, heritage and destination films','Story-driven reels and visual montages']},
 {genre:'Drone & aerial cinematography',key:'urban',desc:'Dynamic aerial perspectives that reveal the scale, layout and atmosphere of a location. Drone coverage is planned around weather, location and required permissions.',deliverables:['Cinematic aerial shots and establishing sequences','Cityscapes, landscapes and architectural visuals','Drone footage for films, events and commercial projects']},
 {genre:'Brand films & social content',desc:'Cinematic content for businesses, creators and brands, designed to communicate a clear identity and feel natural on social platforms.',deliverables:['Product and promotional reels','Café, restaurant and lifestyle visuals','Short-form social campaigns and launch films']},
 {genre:'Real estate & hospitality',key:'property',desc:'Ground-level and aerial visuals that showcase a property’s atmosphere, layout and surroundings, with a polished edit suited to listings and promotional platforms.',deliverables:['Property walkthroughs and cinematic teasers','Aerial views of buildings, land and surrounding areas','Villa, resort and hospitality films']},
 {genre:'Events & wedding films',key:'event',desc:'Atmospheric highlight films that capture both the scale of an occasion and the small details that make it memorable.',deliverables:['Wedding highlights, varmala and cinematic reels','Corporate, college and cultural event coverage','Behind-the-scenes and event recap edits']},
 {genre:'Video editing & colour grading',desc:'Turn raw footage into a cohesive, finished edit with a strong visual rhythm, intentional pacing and consistent colour. Post-production is handled using DaVinci Resolve.',deliverables:['Short-form reel and cinematic film editing','Colour correction, cinematic grading and sound design','Delivery in agreed aspect ratios and platform-ready formats']}
];
serviceEntries.forEach((p)=>{
 const d=document.createElement('details');d.className='service';
 const image=p.key?'<img src="'+asset(p,'jpg')+'" alt="'+p.genre+' portfolio still" loading="lazy">':'';
 d.innerHTML='<summary><h2>'+p.genre+'</h2><b aria-hidden="true">+</b></summary><div class="service-text'+(image?'':' service-text-only')+'">'+image+'<div><p>'+p.desc+'</p><ul>'+p.deliverables.map(x=>'<li>'+x+'</li>').join('')+'</ul><a href="#contact">GET IN TOUCH</a></div></div>';
 $('serviceList').append(d);
});
const nav=$('nav'),menu=document.querySelector('.menu-toggle');menu.onclick=()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open))};
const routes=['home','work','about','services','contact'];let navigationToken=0;
function navigate(initial=false){const next=routes.includes(location.hash.slice(1))?location.hash.slice(1):'home';const token=++navigationToken;const swap=()=>{if(token!==navigationToken)return;page=next;document.body.classList.toggle('home-mode',page==='home');document.querySelectorAll('.page').forEach(s=>{s.hidden=s.id!==page;s.classList.remove('enter');if(!s.hidden&&page!=='home')s.classList.add('enter')});document.querySelectorAll('nav a').forEach(a=>{const is=a.getAttribute('href')==='#'+page;a.classList.toggle('active',is);is?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});document.querySelectorAll('.project video').forEach(v=>v.pause());cards.forEach((c,i)=>{if(page==='home'&&i===active)c.video.play().catch(()=>{});else c.video.pause()});nav.classList.remove('open');menu.setAttribute('aria-expanded','false');window.scrollTo(0,0);if(page==='home')render();document.title=page==='home'?'FRAMEBYVANSH — Film & Visuals':page.toUpperCase()+' — FRAMEBYVANSH'};
 if(initial||reduced.matches){swap();return}const wipe=document.querySelector('.wipe');wipe.classList.remove('transition');void wipe.offsetWidth;wipe.classList.add('transition');setTimeout(swap,280)}
window.addEventListener('hashchange',()=>navigate());navigate(true);setActive(2);render();
if(matchMedia('(pointer:fine)').matches&&!reduced.matches){const cursor=$('cursor');document.addEventListener('pointermove',e=>{cursor.style.left=e.clientX+'px';cursor.style.top=e.clientY+'px';cursor.style.opacity='1';cursor.classList.toggle('hover',!!e.target.closest('a,button,summary'))});document.addEventListener('pointerout',e=>{if(!e.relatedTarget)cursor.style.opacity='0'})}
