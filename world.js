/* After Hours — Walkable Rainlight City · chapter-one overworld */
(() => {
'use strict';
const T=40, CW=36, CH=25, W=CW*T, H=CH*T;
let VIEW_W=860,VIEW_H=520;
const storageKey=a=>'afterhours_world_v2_'+a;
const START={x:18*T,y:16.4*T};
const STAGES={
 prologue:{label:'The missing invitation',hint:'Find the Nightjar and talk to the owl detective.',target:'nightjar'},
 mind:{label:'Act I · Read between the lines',hint:'Visit the Nightjar to begin the personality questions.',target:'nightjar'},
 culture:{label:'Act II · Two home towns',hint:'Find the market guide near the Lantern Market.',target:'market'},
 puzzle:{label:'Act III · The signal',hint:'Meet the station keeper outside the old station.',target:'station'},
 finale:{label:'Case closed · A little promise',hint:'Visit the ticket shop and exchange a real-world voucher.',target:'rewards'}
};
const spots=[
 {id:'nightjar',x:8*T,y:10*T,name:'The Nightjar',person:'The Owl Keeper',kind:'cafe',stage:'mind',symbol:'☕',color:'#f0c487'},
 {id:'market',x:27*T,y:10*T,name:'Lantern Market',person:'The Market Guide',kind:'market',stage:'culture',symbol:'✿',color:'#e4a6ac'},
 {id:'station',x:28*T,y:17*T,name:'Signal Station',person:'The Station Keeper',kind:'station',stage:'puzzle',symbol:'⌁',color:'#a6cbd3'},
 {id:'rewards',x:8*T,y:17*T,name:'Token House',person:'The Ticket Clerk',kind:'shop',stage:'finale',symbol:'★',color:'#d9c68b'},
 {id:'notes',x:18*T,y:9.5*T,name:'Case Noticeboard',person:'A board full of theories',kind:'notes',symbol:'✎',color:'#a4b8df'},
 {id:'phone',x:21*T,y:18*T,name:'Old Telephone',person:'A line to your fellow detective',kind:'notes',symbol:'✆',color:'#9ed6cb'}
];
const blocks=[
 {x:3*T,y:2*T,w:9*T,h:7*T},
 {x:23*T,y:2*T,w:9*T,h:7*T},
 {x:3*T,y:19*T,w:9*T,h:5*T},
 {x:24*T,y:19*T,w:9*T,h:5*T},
 {x:15*T,y:2*T,w:6*T,h:6*T}
];
let view=null, app=null, root=null, canvas=null, ctx=null, bg=null, pos=null, frame=0, last=0;
let keys=new Set(), touches=new Set(), near=null, dialogue=null, alive=false, lastStore=0, movement=0;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const seed=(x,y)=>{let a=Math.sin(x*127.1+y*311.7)*43758.5453;return a-Math.floor(a)};
const byId=id=>spots.find(s=>s.id===id);
const objective=()=>STAGES[app.state.stage]||STAGES.prologue;
const make=(tag,cls,txt)=>{let el=document.createElement(tag);if(cls)el.className=cls;if(txt)el.textContent=txt;return el};
const path=(x,y)=> ((x>=14&&x<=21)||(y>=11&&y<=15)||(y>=9&&y<=10&&((x>=6&&x<=9)||(x>=25&&x<=29)))||(y>=16&&y<=18&&((x>=6&&x<=9)||(x>=26&&x<=30)))||(y>=16&&y<=18&&x>=14&&x<=21));
function safe(x,y){
 if(x<18||y<24||x>W-18||y>H-25)return false;
 if(blocks.some(b=>x>b.x-8&&x<b.x+b.w+8&&y>b.y-10&&y<b.y+b.h+8))return false;
 if(x>16*T-10&&x<19*T+10&&y>12*T-10&&y<15*T+12)return false;
 return true;
}
function remember(){
 try{localStorage.setItem(storageKey(app.actor),JSON.stringify({x:Math.round(pos.x),y:Math.round(pos.y)}))}catch{}
}
function mount(element,current){
 unmount();
 if(!element||!current?.state)return;
 app=current;root=element;
 let saved=null;try{saved=JSON.parse(localStorage.getItem(storageKey(app.actor))||'null')}catch{}
 pos={x:Number(saved?.x)||START.x,y:Number(saved?.y)||START.y};
 if(!safe(pos.x,pos.y))pos={...START};
 root.innerHTML='<div class="cozy-world">'
 +'<header class="cozy-game-top"><div class="cozy-game-logo">After Hours<span>.</span><small>JILL & MARTA’S LITTLE MYSTERY</small></div>'
 +'<nav class="cozy-game-buttons" aria-label="Game menu"><button class="cozy-icon-btn" data-ov-nav="case">☷ Case</button><button class="cozy-icon-btn" data-ov-nav="notes">✎ Notes</button><button class="cozy-icon-btn primary" data-ov-nav="shop">🎟 Rewards</button><button class="cozy-icon-btn" data-ov-settings aria-label="Settings">⚙</button></nav></header>'
 +'<div class="cozy-stage"><canvas id="ov-canvas" width="860" height="520" tabindex="0" aria-label="Move through Rainlight City using WASD or arrows. Press E to speak to a person."></canvas>'
 +'<div class="cozy-quest"><small>✦ CHAPTER 01 · CURRENT CLUE</small><strong id="ov-quest-title"></strong><span id="ov-quest-hint"></span></div>'
 +'<div class="cozy-compass" aria-hidden="true">☾</div><div id="ov-near" class="cozy-tip" aria-live="polite"></div><div id="ov-dialogue" class="cozy-dialogue" role="dialog" aria-label="NPC dialogue" hidden></div></div>'
 +'<footer class="cozy-foot"><div class="cozy-foot-help"><b>W A S D</b> or <b>↑ ← ↓ →</b> move &nbsp;·&nbsp; <b>E</b> talk<small>Your progress saves automatically ♡</small></div><div class="cozy-pad" aria-label="Touch movement controls"><button type="button" data-ov-dir="up" aria-label="Up">▲</button><div><button type="button" data-ov-dir="left" aria-label="Left">◀</button><button type="button" class="cozy-talk" data-ov-interact aria-label="Talk">TALK</button><button type="button" data-ov-dir="right" aria-label="Right">▶</button></div><button type="button" data-ov-dir="down" aria-label="Down">▼</button></div></footer></div>';

 canvas=root.querySelector('#ov-canvas');ctx=canvas.getContext('2d',{alpha:false});
 resizeCanvas();const display=ctx;bg=document.createElement('canvas');bg.width=W;bg.height=H;ctx=bg.getContext('2d');drawWorld();ctx=display;
 if(!ctx){root.textContent='This browser does not support the 2D canvas needed for the walking map.';return;}
 updateObjective();
 root.addEventListener('click',onClick);
 root.addEventListener('pointerdown',onPointerDown);
 root.addEventListener('pointerup',onPointerUp);
 root.addEventListener('pointercancel',onPointerUp);
 root.addEventListener('pointerleave',onPointerUp);
 document.addEventListener('keydown',onKeyDown);
 document.addEventListener('keyup',onKeyUp);
 window.addEventListener('blur',onBlur);
 window.addEventListener('resize',resizeCanvas);
 canvas.addEventListener('click',onMapClick);
 alive=true;last=performance.now();frame=requestAnimationFrame(tick);
}
function unmount(){
 if(alive)remember();
 alive=false;cancelAnimationFrame(frame);keys.clear();touches.clear();
 document.removeEventListener('keydown',onKeyDown);document.removeEventListener('keyup',onKeyUp);
 window.removeEventListener('blur',onBlur);
 window.removeEventListener('resize',resizeCanvas);
 if(canvas)canvas.removeEventListener('click',onMapClick);
 if(root){root.removeEventListener('click',onClick);root.removeEventListener('pointerdown',onPointerDown);root.removeEventListener('pointerup',onPointerUp);root.removeEventListener('pointercancel',onPointerUp);root.removeEventListener('pointerleave',onPointerUp)}
 root=null;canvas=null;ctx=null;bg=null;app=null;dialogue=null;near=null;
}
function updateObjective(){
 let q=objective(),t=root?.querySelector('#ov-quest-title'),h=root?.querySelector('#ov-quest-hint');
 if(t)t.textContent=q.label;if(h)h.textContent=q.hint;
}
function resizeCanvas(){if(!canvas)return;const mobile=window.innerWidth<700;VIEW_W=mobile?500:860;VIEW_H=mobile?650:520;canvas.width=VIEW_W;canvas.height=VIEW_H;}
function onKeyDown(e){
 if(!alive||document.querySelector('.modal-backdrop,.cozy-page-overlay'))return;
 if(e.target.matches('input,textarea,select')||e.target.isContentEditable)return;
 const k=e.key.toLowerCase();
 if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','e',' ','escape'].includes(k))e.preventDefault();
 if(k==='e'||k===' '){if(!e.repeat)interact();return;}
 if(k==='escape'){closeDialogue();return;}
 keys.add(k);
}
function onKeyUp(e){keys.delete(e.key.toLowerCase())}
function onBlur(){keys.clear();touches.clear();remember()}
function onPointerDown(e){let b=e.target.closest('[data-ov-dir]');if(!b)return;e.preventDefault();b.setPointerCapture?.(e.pointerId);touches.add(b.dataset.ovDir);b.classList.add('holding')}
function onPointerUp(e){let b=e.target.closest('[data-ov-dir]');if(!b)return;touches.delete(b.dataset.ovDir);b.classList.remove('holding')}
function onClick(e){
 const nav=e.target.closest('[data-ov-nav]');if(nav){app.onOpen(nav.dataset.ovNav);return;}
 if(e.target.closest('[data-ov-interact]')){interact();return;}
 if(e.target.closest('[data-ov-close]')){closeDialogue();return;}if(e.target.closest('[data-ov-settings]')){app.onSettings?.();return;}
}
function onMapClick(e){
 if(!alive||dialogue)return;
 let r=canvas.getBoundingClientRect(),px=(e.clientX-r.left)*VIEW_W/r.width,py=(e.clientY-r.top)*VIEW_H/r.height;
 let cam=camera(),w={x:px+cam.x,y:py+cam.y};
 let s=spots.find(s=>dist(s,w)<42&&dist(s,pos)<94);
 if(s)openDialogue(s);
}
function closest(){return spots.filter(s=>dist(s,pos)<92).sort((a,b)=>dist(a,pos)-dist(b,pos))[0]||null}
function interact(){if(dialogue){closeDialogue();return;}let s=closest();if(s)openDialogue(s);else whisper('Walk closer to a glowing character, then press E.')}
function whisper(msg){let el=root?.querySelector('#ov-near');if(!el)return;el.textContent=msg;el.classList.add('visible');setTimeout(()=>{if(alive&&!dialogue)updateNear()},2300)}
function updateNear(){
 let el=root?.querySelector('#ov-near');if(!el||dialogue)return;
 near=closest();
 el.textContent=near?'[ E ]  TALK TO '+near.person.toUpperCase():'Follow the lantern-lit roads. Find clues around town.';
 el.classList.toggle('visible',!!near);
}
function closeDialogue(){dialogue=null;let el=root?.querySelector('#ov-dialogue');if(el){el.hidden=true;el.innerHTML=''}updateNear();canvas?.focus({preventScroll:true})}
function openDialogue(s){
 dialogue=s.id;keys.clear();touches.clear();
 let el=root?.querySelector('#ov-dialogue');if(!el)return;
 let q=objective(),target=q.target===s.id,action=s.kind==='notes'?'notes':s.kind==='shop'?'shop':'case';
 let speech,cta='OPEN CASE FILE';
 if(s.id==='nightjar'){speech=app.state.stage==='prologue'?'An invitation vanished at 11:47. The first clue is hidden in the questions we ask each other.':'Welcome back. Every detective reveals something through their choices.'}
 else if(s.id==='market'){speech='Taiwan and Poland may be far apart, but a good clue can travel across continents. Ready for a culture challenge?'}
 else if(s.id==='station'){speech='The signal is broken in two. Neither of you can solve the cipher without the other half.'}
 else if(s.id==='rewards'){speech=app.state.stage==='finale'?'Case closed. Spend your hard-earned coins on coffee, drinks, and small adventures to share in person.':'My tokens are for detectives who finish their investigation. Come back after the final clue.';cta='VISIT TOKEN SHOP'}
 else if(s.id==='notes'||s.id==='phone'){speech='Send a theory, a joke, or a useful clue to your partner. Your field notes follow the shared case.';cta='OPEN FIELD NOTES'}
 let canGo= s.id==='rewards' ? app.state.stage==='finale' : s.kind==='notes'||target||(s.id==='nightjar'&&app.state.stage==='prologue');
 if(!canGo){speech+=' Your next clue is elsewhere: '+q.hint;cta='SEE CURRENT LEAD';action='case'}
 el.innerHTML='<div class="cozy-dialogue-top"><span class="cozy-npc-face">'+s.symbol+'</span><div><small>'+s.name.toUpperCase()+'</small><strong>'+s.person+'</strong></div><button class="cozy-close" type="button" data-ov-close aria-label="Close">×</button></div><p>'+speech+'</p><div class="cozy-dialogue-actions"><button type="button" data-ov-nav="'+action+'">'+cta+' ↗</button><button type="button" data-ov-close>Keep exploring</button></div>';
 el.hidden=false;
}
function camera(){return {x:clamp(pos.x-VIEW_W/2,0,W-VIEW_W),y:clamp(pos.y-VIEW_H/2,0,H-VIEW_H)}}
function tick(time){
 if(!alive)return;
 const dt=Math.min(.06,(time-last)/1000||.016);last=time;
 let dx=0,dy=0;
 if(!dialogue&&!document.querySelector('.modal-backdrop,.cozy-page-overlay')){
 if(keys.has('a')||keys.has('arrowleft')||touches.has('left'))dx--;
 if(keys.has('d')||keys.has('arrowright')||touches.has('right'))dx++;
 if(keys.has('w')||keys.has('arrowup')||touches.has('up'))dy--;
 if(keys.has('s')||keys.has('arrowdown')||touches.has('down'))dy++;
 }
 if(dx||dy){
 let n=Math.hypot(dx,dy),speed=158,fx=dx/n*speed*dt,fy=dy/n*speed*dt;
 if(safe(pos.x+fx,pos.y))pos.x+=fx;
 if(safe(pos.x,pos.y+fy))pos.y+=fy;
 movement+=dt; if(time-lastStore>1000){remember();lastStore=time;}
 }
 renderMap(time,!!(dx||dy));if(!dialogue)updateNear();
 frame=requestAnimationFrame(tick);
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
function fillRound(x,y,w,h,r,c){ctx.beginPath();ctx.fillStyle=c;ctx.roundRect(x,y,w,h,r);ctx.fill()}
function oval(x,y,rx,ry,c){ctx.beginPath();ctx.fillStyle=c;ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
function ball(x,y,r,c){ctx.beginPath();ctx.fillStyle=c;ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function line(x,y,x2,y2,color,width=2){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
function textLabel(v,x,y,size=12,color='#fff1de'){ctx.fillStyle=color;ctx.textAlign='center';ctx.font='bold '+size+'px Georgia,serif';ctx.fillText(v,x,y)}
function drawTile(x,y){
 let n=seed(x,y),isRoad=path(x,y),px=x*T,py=y*T;
 rect(px,py,T+1,T+1,isRoad?(n>.55?'#afa3a9':'#b5abb0'):(n>.5?'#76988e':'#80a092'));
 if(isRoad){
  fillRound(px+3,py+5,34,31,5,n>.55?'#c3b8b7':'#beb4b6');
  line(px+38,py+7,px+38,py+34,'#9f969d',1);
  if(n>.78)fillRound(px+12,py+30,6,3,1,'#e4c9be');
 }else{
  if(n>.2)line(px+8,py+12,px+12,py+19,'#548271',1.7);
  if(n>.76){ball(px+24,py+15,3,'#f0b2bb');ball(px+30,py+15,3,'#ffdfcb');ball(px+28,py+20,3,'#ead0af')}
  if(n<.18){ball(px+10,py+29,2,'#d4e2b0');ball(px+17,py+31,2,'#edc7c4')}
 }
}
function tree(x,y,n=1){
 const px=x*T+20,py=y*T+20;
 oval(px+2,py+25,22,9,'#5d8172');
 fillRound(px-5,py+2,10,30,4,'#7c746e');
 ball(px-10,py-3,17,n%2?'#95b1a4':'#9bb8a6');
 ball(px+10,py-7,20,n%2?'#a6bba9':'#9fb7a3');
 ball(px,py-24,19,'#b7cbb5');
 ball(px+10,py-27,7,'#cfdbbb');
 if(n%3===0){ball(px-15,py-5,6,'#f3bac6');ball(px+13,py-15,5,'#e7abbc')}
}
function lamp(x,y){
 const px=x*T+T/2,py=y*T+T/2;
 oval(px,py+25,18,6,'#5e7580');
 fillRound(px-3,py-8,6,40,2,'#5e6674');
 oval(px,py-18,11,12,'#f4d2a0');
 ball(px,py-18,18,'#f6d9a03c');
 fillRound(px-10,py-31,20,6,3,'#666274');
}
function building(b,roof,face,name,subtitle){
 const {x,y,w,h}=b;
 fillRound(x+9,y+16,w-5,h-8,12,'#565b70');
 fillRound(x,y+16,w,h-16,11,face);
 // roof with a soft gable and shingles
 ctx.beginPath();ctx.moveTo(x-19,y+54);ctx.lineTo(x+36,y-10);ctx.lineTo(x+w-36,y-10);ctx.lineTo(x+w+19,y+54);ctx.closePath();ctx.fillStyle=roof;ctx.fill();
 fillRound(x-20,y+44,w+40,17,6,'#65576e');
 for(let i=0;i<3;i++)line(x+38,y+3+i*11,x+w-38,y+3+i*11,'#ffffff20',3);
 fillRound(x+26,y+65,w-52,31,9,'#565569');
 fillRound(x+31,y+68,w-62,23,7,'#e9c7a1');
 textLabel(name,x+w/2,y+85,Math.min(15,240/name.length+2),'#725461');
 // lit shop windows
 for(const dx of [30,w-107]){
  fillRound(x+dx,y+111,77,76,17,'#6f5b70');
  fillRound(x+dx+7,y+117,63,63,13,'#f8cf9a');
  line(x+dx+38,y+120,x+dx+38,y+179,'#aa7f82',5);
  line(x+dx+8,y+150,x+dx+69,y+150,'#aa7f82',4);
  fillRound(x+dx+10,y+177,57,8,3,'#775f72');
 }
 fillRound(x+w/2-26,y+h-65,52,65,15,'#735e74');
 fillRound(x+w/2-19,y+h-57,38,57,13,'#b38a90');
 ball(x+w/2+12,y+h-28,3,'#ffddaa');
 for(const dx of [15,w-15]){
  fillRound(x+dx-12,y+h-26,24,23,5,'#a97b79');
  ball(x+dx-5,y+h-34,12,'#739987');ball(x+dx+6,y+h-39,13,'#87ae91');
  ball(x+dx-1,y+h-48,5,'#f4bdc6');
 }
}
function drawWorld(){
 for(let y=0;y<CH;y++)for(let x=0;x<CW;x++)drawTile(x,y);
 for(let y=0;y<CH;y++)for(let x=0;x<CW;x++){
  const n=seed(x+317,y+127),isRoad=path(x,y);
  if(!isRoad&&!blocks.some(b=>x*T>=b.x-T&&x*T<b.x+b.w+T&&y*T>=b.y-T&&y*T<b.y+b.h+T)&&n>.88)tree(x,y,Math.floor(n*100));
 }
 for(const [x,y] of [[13,10],[22,10],[13,16],[22,16],[17,18],[19,9]])lamp(x,y);
 building(blocks[0],'#956877','#c39b99','THE NIGHTJAR','CAFÉ / 11:47 PM');
 building(blocks[1],'#907791','#c6b0a4','LANTERN MARKET','TAIWAN × POLAND');
 building(blocks[2],'#a28274','#bfa897','TOKEN HOUSE','COFFEE · REWARDS');
 building(blocks[3],'#7194a2','#a9c4bc','SIGNAL STATION','ARCHIVE / CLOSED');
 building(blocks[4],'#758b87','#b2c4b9','TOWN HALL','RAINLIGHT');
 // fountain
 const fx=17.5*T,fy=13.4*T;
 oval(fx,fy+13,90,46,'#7c8896');
 oval(fx,fy+4,86,43,'#e1c8bb');
 oval(fx,fy,76,33,'#85b0b8');
 oval(fx,fy-3,58,23,'#a4c5ca');
 ball(fx,fy-19,15,'#f4d2b5');
 oval(fx,fy-28,10,6,'#f6e7d6');
 for(const [i,j] of [[-49,3],[36,9],[-2,13]])ball(fx+i,fy+j,3,'#d7e9e1');
 // noticeboard and telephone
 fillRound(18*T-19,9.5*T-39,38,40,5,'#a08282');fillRound(18*T-14,9.5*T-32,28,27,3,'#f1dec5');textLabel('?',18*T,9.5*T-13,21,'#6a6977');
 fillRound(21*T-12,18*T-35,24,35,5,'#708e91');ball(21*T,18*T-21,8,'#eed9ab');
}
function sprite(px,py,role,walking=false,dt=0,scale=1){
 ctx.save();ctx.translate(px,py);ctx.scale(scale,scale);
 let jill=role==='jill',skin=jill?'#f1c9ad':'#f7d9bd',hair=jill?'#55434b':'#b28a75',coat=jill?'#e5c49f':'#738aa7',trim=jill?'#9c7f70':'#e0b9aa';
 const step=walking?Math.sin(dt*12)*5:0;
 oval(0,9,30,9,'#475c6a69');
 fillRound(-18,-8+step,14,20,6,'#66565e');fillRound(4,-8-step,14,20,6,'#66565e');
 fillRound(-24,-43,48,40,16,'#5b657c');
 fillRound(-21,-43,42,41,16,coat);
 fillRound(-27,-35+step/3,12,23,6,coat);fillRound(16,-35-step/3,12,23,6,coat);
 fillRound(-4,-39,8,32,4,trim);
 fillRound(-10,-30,20,5,2,'#faf0dd');
 oval(0,-75,29,27,hair);
 oval(0,-67,27,25,skin);
 if(jill){
  oval(-18,-79,11,17,hair);oval(19,-78,10,17,hair);
  fillRound(-28,-100,56,10,5,'#957c77');oval(0,-103,25,10,'#ad9089');
  fillRound(-17,-109,34,15,6,'#aa8d85');
 }else{
  ball(15,-99,14,hair);ball(19,-102,9,'#cfa68b');
  oval(-22,-76,8,19,hair);oval(22,-77,8,18,hair);
  oval(0,-91,22,11,hair);
 }
 oval(-11,-66,3.6,5,'#48434d');oval(10,-66,3.6,5,'#48434d');
 ball(-11,-67,1.4,'#fff');ball(10,-67,1.4,'#fff');
 oval(-19,-56,6,3,'#ec9f9f91');oval(19,-56,6,3,'#ec9f9f91');
 line(-3,-53,3,-53,'#b7807b',1.5);
 ctx.restore();
}
function owl(px,py){
 ctx.save();ctx.translate(px,py);
 oval(0,9,27,8,'#45596d85');
 fillRound(-20,-34,40,44,14,'#886e70');
 ctx.beginPath();ctx.moveTo(-27,-70);ctx.lineTo(-21,-92);ctx.lineTo(-5,-77);ctx.lineTo(9,-77);ctx.lineTo(24,-91);ctx.lineTo(29,-62);ctx.closePath();ctx.fillStyle='#9e8077';ctx.fill();
 oval(0,-61,28,29,'#c6a18c');
 oval(-12,-63,15,18,'#f5e3cb');oval(13,-63,15,18,'#f5e3cb');
 ball(-11,-61,8,'#fff8ea');ball(13,-61,8,'#fff8ea');
 ball(-10,-60,4,'#40404b');ball(14,-60,4,'#40404b');
 ctx.strokeStyle='#67545b';ctx.lineWidth=2;ctx.beginPath();ctx.arc(-11,-62,12,0,7);ctx.moveTo(1,-62);ctx.arc(13,-62,12,0,7);ctx.stroke();
 ctx.beginPath();ctx.moveTo(-4,-47);ctx.lineTo(6,-47);ctx.lineTo(1,-39);ctx.closePath();ctx.fillStyle='#dfa371';ctx.fill();
 fillRound(-15,-29,30,31,9,'#74627a');
 ctx.beginPath();ctx.moveTo(-10,-18);ctx.lineTo(0,-14);ctx.lineTo(-10,-9);ctx.moveTo(10,-18);ctx.lineTo(0,-14);ctx.lineTo(10,-9);ctx.fillStyle='#d38f96';ctx.fill();
 ball(0,-14,3,'#f3d4b8');
 ctx.restore();
}
function drawSpot(s,time){
 const {x:px,y:py}=s,bob=Math.sin(time/360+s.x)*3;
 if(s.id==='nightjar')owl(px,py);
 else if(s.kind==='notes'){fillRound(px-15,py-30,30,39,5,'#a58b7d');fillRound(px-11,py-25,22,29,3,'#f1e1c6');textLabel('?',px,py-5,20,'#66677a')}
 else if(s.id==='phone'){fillRound(px-12,py-29,24,38,6,'#779b9e');fillRound(px-7,py-24,14,18,3,'#f8d9a5');ball(px,py+1,3,'#e7b5a7')}
 else sprite(px,py,s.id==='market'?'marta':'jill',false,0,.82);
 ball(px,py-117+bob,22,'#fff0d5');
 ball(px,py-117+bob,18,'#f2d5b2');
 textLabel(s.symbol,px,py-110+bob,21,'#716475');
 if(near?.id===s.id){ctx.strokeStyle='#fdf2cb';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(px,py+12,31,13,0,0,7);ctx.stroke()}
}
function renderMap(time,walking){
 if(!ctx||!app)return;
 const cam=camera();
 rect(0,0,VIEW_W,VIEW_H,'#789a96');
 ctx.save();ctx.translate(-Math.round(cam.x),-Math.round(cam.y));
 if(bg)ctx.drawImage(bg,0,0);
 else drawWorld();
 for(const s of spots)drawSpot(s,time);
 sprite(pos.x,pos.y,app.actor,walking,movement*8,1);
 ctx.restore();
 const overlay=ctx.createLinearGradient(0,0,0,VIEW_H);overlay.addColorStop(0,'#29324e26');overlay.addColorStop(.7,'#27334d00');overlay.addColorStop(1,'#16293d35');ctx.fillStyle=overlay;ctx.fillRect(0,0,VIEW_W,VIEW_H);
 if(VIEW_W>600){fillRound(VIEW_W-167,VIEW_H-54,149,34,13,'#fff7e7e8');textLabel((app.actor==='jill'?'JILL':'MARTA')+' ✿ EXPLORING',VIEW_W-93,VIEW_H-32,12,'#5e6874')}
}
function miniMap(){
 const x=VIEW_W-135,y=15,s=3.2;
 rect(x-11,y-8,130,102,'rgba(9,19,31,.88)');
 for(let i=0;i<blocks.length;i++){let b=blocks[i];rect(x+b.x/T*s,y+b.y/T*s,b.w/T*s,b.h/T*s,'#7b7d84')}
 for(let p of spots)rect(x+p.x/T*s-2,y+p.y/T*s-2,5,5,p.color);
 rect(x+pos.x/T*s-3,y+pos.y/T*s-3,7,7,'#fff0bb');
}
window.AfterHoursWorld={mount,unmount};
})();