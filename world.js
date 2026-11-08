/* After Hours — Walkable Rainlight City · chapter-one overworld */
(() => {
'use strict';
const T=40, CW=36, CH=25, W=CW*T, H=CH*T, VIEW_W=860, VIEW_H=520;
const storageKey=a=>'afterhours_world_v1_'+a;
const START={x:18*T,y:13*T};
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
let view=null, app=null, root=null, canvas=null, ctx=null, pos=null, frame=0, last=0;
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
 return !blocks.some(b=>x>b.x-8&&x<b.x+b.w+8&&y>b.y-10&&y<b.y+b.h+8);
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
 root.innerHTML='<section class="ov-world"><div class="ov-title"><div><span class="ov-eyebrow">AFTER HOURS / RAINLIGHT CITY</span><h2>Explore the city<span class="ov-gold">.</span></h2><p>A walkable mystery. Two detectives, one missing invitation.</p></div><div class="ov-pill">11:47 PM <span>✦</span> MOONLIT</div></div><div class="ov-objective"><div><span class="ov-target">CURRENT LEAD</span><strong id="ov-quest-title"></strong><small id="ov-quest-hint"></small></div><button type="button" class="ov-case-btn" data-ov-nav="case">OPEN CASE FILE ↗</button></div><div class="ov-stage"><canvas id="ov-canvas" width="860" height="520" tabindex="0" aria-label="Move the detective through the city with arrow keys or WASD. Approach a person and press E to interact."></canvas><div class="ov-corner">RAINLIGHT <span>●</span> CITY</div><div class="ov-near" id="ov-near" aria-live="polite"></div><div class="ov-dialogue" id="ov-dialogue" role="dialog" aria-label="Character dialogue" hidden></div></div><div class="ov-bottom"><div class="ov-instructions"><b>MOVE</b> WASD / ARROWS <span>·</span> <b>TALK</b> E / SPACE <span>·</span> <b>ESC</b> Close <br><small>Your walking position saves in this browser. Shared quests remain in the case file.</small></div><div class="ov-pad" aria-label="Touch movement controls"><button type="button" data-ov-dir="up" aria-label="Up">▲</button><div><button type="button" data-ov-dir="left" aria-label="Left">◀</button><button type="button" class="ov-talk" data-ov-interact aria-label="Talk to nearby character">TALK</button><button type="button" data-ov-dir="right" aria-label="Right">▶</button></div><button type="button" data-ov-dir="down" aria-label="Down">▼</button></div></div><div class="ov-locations"><span><i class="ov-dot" style="background:#edbe85"></i> Nightjar Café</span><span><i class="ov-dot" style="background:#db9ea9"></i> Lantern Market</span><span><i class="ov-dot" style="background:#a4cad6"></i> Signal Station</span><span><i class="ov-dot" style="background:#d5c78c"></i> Token House</span></div><div class="ov-private">In online mode, mission progress is shared, but live character positions are not yet synchronized.</div></section>';
 canvas=root.querySelector('#ov-canvas');ctx=canvas.getContext('2d',{alpha:false});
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
 canvas.addEventListener('click',onMapClick);
 alive=true;last=performance.now();frame=requestAnimationFrame(tick);
}
function unmount(){
 if(alive)remember();
 alive=false;cancelAnimationFrame(frame);keys.clear();touches.clear();
 document.removeEventListener('keydown',onKeyDown);document.removeEventListener('keyup',onKeyUp);
 window.removeEventListener('blur',onBlur);
 if(canvas)canvas.removeEventListener('click',onMapClick);
 if(root){root.removeEventListener('click',onClick);root.removeEventListener('pointerdown',onPointerDown);root.removeEventListener('pointerup',onPointerUp);root.removeEventListener('pointercancel',onPointerUp);root.removeEventListener('pointerleave',onPointerUp)}
 root=null;canvas=null;ctx=null;app=null;dialogue=null;near=null;
}
function updateObjective(){
 let q=objective(),t=root?.querySelector('#ov-quest-title'),h=root?.querySelector('#ov-quest-hint');
 if(t)t.textContent=q.label;if(h)h.textContent=q.hint;
}
function onKeyDown(e){
 if(!alive||document.querySelector('.modal-backdrop'))return;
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
 if(e.target.closest('[data-ov-close]')){closeDialogue()}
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
function whisper(msg){let el=root?.querySelector('#ov-near');if(!el)return;el.textContent=msg;el.classList.add('ov-show');setTimeout(()=>{if(alive&&!dialogue)updateNear()},2300)}
function updateNear(){
 let el=root?.querySelector('#ov-near');if(!el||dialogue)return;
 near=closest();
 el.textContent=near?'[ E ]  TALK TO '+near.person.toUpperCase():'Follow the lantern-lit roads. Find clues around town.';
 el.classList.toggle('ov-show',!!near);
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
 el.innerHTML='<div class="ov-dialog-head"><span class="ov-portrait">'+s.symbol+'</span><div><small>'+s.name.toUpperCase()+'</small><strong>'+s.person+'</strong></div><button type="button" data-ov-close aria-label="Close conversation">✕</button></div><p>'+speech+'</p><div class="ov-dialog-actions"><button type="button" data-ov-nav="'+action+'">'+cta+' ↗</button><button type="button" data-ov-close>Keep exploring</button></div>';
 el.hidden=false;
}
function camera(){return {x:clamp(pos.x-VIEW_W/2,0,W-VIEW_W),y:clamp(pos.y-VIEW_H/2,0,H-VIEW_H)}}
function tick(time){
 if(!alive)return;
 const dt=Math.min(.06,(time-last)/1000||.016);last=time;
 let dx=0,dy=0;
 if(!dialogue&&!document.querySelector('.modal-backdrop')){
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
function textLabel(s,x,y,size=12,color='#f8edcc'){ctx.fillStyle=color;ctx.font='bold '+size+'px "Courier New",monospace';ctx.textAlign='center';ctx.fillText(s,x,y)}
function drawTile(x,y){
 let n=seed(x,y),r=path(x,y),xx=x*T,yy=y*T;
 rect(xx,yy,T+1,T+1,r?(n>.5?'#384653':'#3c4a56'):(n>.7?'#244443':'#203e40'));
 if(r){
  rect(xx+3,yy+3,T-6,T-6,n>.5?'#3b4854':'#3f4b57');
  rect(xx+T-2,yy+3,1,T-6,'#293743');
  if(n>.67)rect(xx+11,yy+28,4,2,'#62727a');
 }else{
  if(n>.45)rect(xx+9,yy+9,2,5,'#315852');
  if(n>.76)rect(xx+30,yy+25,3,3,'#588070');
  if(n<.12)rect(xx+15,yy+26,2,3,'#8b8d69');
 }
}
function tree(x,y,n=1){
 let ox=x*T,oy=y*T;
 rect(ox+18,oy+22,7,19,'#3f3637');
 rect(ox+7,oy+3,31,27,n%2?'#36544d':'#426453');
 rect(ox+13,oy-3,22,25,'#52755d');
 rect(ox+10,oy+12,12,5,'#71906c');
 rect(ox+25,oy+5,5,5,'#8da981');
}
function lamp(x,y){
 let px=x*T+T/2,py=y*T+T/2;
 ctx.fillStyle='rgba(248,184,99,.10)';ctx.beginPath();ctx.arc(px,py,37,0,7);ctx.fill();
 rect(px-2,py-7,4,33,'#1c2933');rect(px-6,py-11,12,9,'#dba66c');rect(px-3,py-10,6,6,'#fff0b3');
}
function building(b,roof,face,name,subtitle){
 const x=b.x,y=b.y,w=b.w,h=b.h;
 rect(x+8,y+17,w-8,h-4,'#121c29');
 rect(x,y+22,w,h-22,face);
 rect(x+2,y+3,w-4,37,roof);
 rect(x+13,y+44,w-26,5,'#847368');
 for(let i=0;i<3;i++){
  let xx=x+25+i*(w-55)/2;
  rect(xx,y+71,44,49,'#172638');rect(xx+5,y+76,34,35,'#cba26d');
  rect(xx+21,y+76,3,35,'#3f3740');rect(xx+5,y+92,34,3,'#3f3740');
 }
 rect(x+w/2-21,y+h-59,42,59,'#1b2c3c');rect(x+w/2-16,y+h-51,32,45,'#4f6373');
 rect(x+w/2+10,y+h-29,5,5,'#e5bc82');
 rect(x+18,y+32,w-36,31,'#152433');
 textLabel(name,x+w/2,y+53,16,'#e9c18b');
 if(subtitle)textLabel(subtitle,x+w/2,y+69,8,'#a8b9c0');
}
function drawWorld(){
 for(let y=0;y<CH;y++)for(let x=0;x<CW;x++)drawTile(x,y);
 for(let y=0;y<CH;y++)for(let x=0;x<CW;x++){
  let n=seed(x+317,y+127),road=path(x,y);
  if(!road&&!blocks.some(b=>x*T>=b.x-T&&x*T<b.x+b.w+T&&y*T>=b.y-T&&y*T<b.y+b.h+T)&&n>.86)tree(x,y,Math.floor(n*100));
 }
 for(const [x,y] of [[13,10],[22,10],[13,16],[22,16],[17,18],[19,9]])lamp(x,y);
 building(blocks[0],'#513e4b','#293a4d','THE NIGHTJAR','CAFÉ / 11:47 PM');
 building(blocks[1],'#665063','#384358','LANTERN MARKET','TAIWAN × POLAND');
 building(blocks[2],'#5b4942','#33484a','TOKEN HOUSE','COFFEE · REWARDS');
 building(blocks[3],'#445b61','#2c3c4d','SIGNAL STATION','ARCHIVE / CLOSED');
 building(blocks[4],'#3e4e59','#37485a','TOWN HALL','RAINLIGHT');
 // Town fountain and case noticeboard
 rect(16*T,12*T,3*T,3*T,'#263f50');
 rect(16*T+9,12*T+9,3*T-18,3*T-18,'#386b7b');
 ctx.fillStyle='#7aa4a1';ctx.beginPath();ctx.arc(17.5*T,13.5*T,21,0,7);ctx.fill();
 ctx.fillStyle='#c2d5c1';ctx.beginPath();ctx.arc(17.5*T,13.5*T,7,0,7);ctx.fill();
 rect(18*T-12,9.5*T-30,24,27,'#bca17a');
 rect(18*T-17,9.5*T-35,34,8,'#554a47');
 textLabel('?',18*T,9.5*T-10,17,'#223348');
 rect(21*T-9,18*T-24,17,31,'#374f56');rect(21*T-4,18*T-19,8,10,'#dbbb83');
}
function sprite(px,py,role,walking=false,dt=0){
 let z=walking?Math.round(Math.sin(dt*12)*3):0;
 rect(px-13,py+10,26,6,'rgba(7,15,27,.46)');
 rect(px-10,py+3+z,8,11,'#181e2c');rect(px+2,py+3-z,8,11,'#181e2c');
 rect(px-12,py-21,24,29,role==='marta'?'#8d718a':'#ae8a6f');
 rect(px-4,py-18,8,17,role==='marta'?'#d1b0a9':'#d8b78e');
 rect(px-9,py-44,18,21,'#efc3aa');
 rect(px-11,py-45,22,9,role==='marta'?'#664a49':'#352f37');
 rect(px-12,py-39,4,10,role==='marta'?'#664a49':'#352f37');
 rect(px-7,py-30,2,2,'#26333a');rect(px+5,py-30,2,2,'#26333a');
 if(role==='jill'){rect(px-15,py-48,30,6,'#3e3a40');rect(px-10,py-55,20,9,'#3e3a40')}
 else{rect(px+7,py-39,7,19,'#664a49')}
}
function drawSpot(s,time){
 const px=s.x,py=s.y;
 let bob=Math.sin(time/320+s.x)*3;
 ctx.fillStyle='rgba(252,203,129,.18)';ctx.beginPath();ctx.arc(px,py,32,0,7);ctx.fill();
 if(s.kind==='notes'){rect(px-14,py-25,28,36,'#ac9779');rect(px-11,py-20,22,27,'#ded0b2');textLabel('?',px,py,17,'#354858')}
 else if(s.id==='phone'){rect(px-10,py-23,20,31,'#72999c');rect(px-7,py-14,14,5,'#d9c99b')}
 else sprite(px,py,'marta',false);
 rect(px-13,py-73+bob,26,24,'#182b3c');rect(px-12,py-72+bob,24,22,'#dbc18f');
 textLabel(s.symbol,px,py-54+bob,17,'#263143');
 if(near?.id===s.id){ctx.strokeStyle='#f4d198';ctx.lineWidth=2;ctx.strokeRect(px-21,py-57,42,72)}
}
function renderMap(time,walking){
 if(!ctx||!app)return;
 ctx.clearRect(0,0,VIEW_W,VIEW_H);
 rect(0,0,VIEW_W,VIEW_H,'#1a2f38');
 let cam=camera();
 ctx.save();ctx.translate(-Math.round(cam.x),-Math.round(cam.y));
 drawWorld();
 for(let s of spots)drawSpot(s,time);
 sprite(pos.x,pos.y,app.actor,walking,movement*8);
 ctx.restore();
 // Atmospheric overlays and city coordinates
 let grad=ctx.createLinearGradient(0,0,0,VIEW_H);grad.addColorStop(0,'rgba(6,15,28,.15)');grad.addColorStop(.6,'rgba(6,15,28,0)');grad.addColorStop(1,'rgba(6,15,28,.33)');
 ctx.fillStyle=grad;ctx.fillRect(0,0,VIEW_W,VIEW_H);
 rect(14,14,179,29,'rgba(13,25,39,.85)');
 ctx.textAlign='left';ctx.font='bold 12px Courier New';ctx.fillStyle='#f0d3a5';ctx.fillText((app.actor==='jill'?'JILL':'MARTA')+'  ·  EXPLORING',25,33);
 miniMap();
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