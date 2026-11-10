/* The town is composed from independent depth-sorted entities, never a flat image. */
(() => {
'use strict';
const G=window.AfterHoursGeometry,W=G.width,H=G.height;
const stages={
 prologue:['The missing invitation','Talk to the Owl at The Nightjar.','nightjar'],
 mind:['Read between the lines','The Owl has questions for two detectives.','nightjar'],
 culture:['Two home towns','Follow the bridge to the Lantern Market.','market'],
 puzzle:['A signal for two','Find the keeper at Signal Station.','station'],
 finale:['A little promise','Visit Token House to exchange your coins.','rewards']
};
const spots=[
 {id:'nightjar',x:490,y:555,name:'The Owl',place:'The Nightjar',art:5,symbol:'☕'},
 {id:'market',x:1500,y:540,name:'Mila · Market guide',place:'Lantern Market',art:4,symbol:'✿'},
 {id:'station',x:1430,y:1170,name:'Theo · Station keeper',place:'Signal Station',art:3,symbol:'⌁'},
 {id:'rewards',x:620,y:1100,name:'The Ticket Owl',place:'Token House',art:5,symbol:'🎟'},
 {id:'notes',x:835,y:755,name:'Shared field journal',place:'The riverside post',symbol:'✎'},
 {id:'petals',x:785,y:480,name:'A pressed flower',place:'Beside the café',evidence:'petals',symbol:'✿',speech:'A violet flower slipped from the envelope. Its ribbon says: “Some stories need two points of view.”'},
 {id:'receipt',x:1130,y:790,name:'A torn receipt',place:'Across the canal',evidence:'receipt',symbol:'▱',speech:'Two cups. One table. The time is circled: 11:47. Someone was waiting for both detectives.'},
 {id:'seal',x:1600,y:735,name:'A little wax seal',place:'Lantern Lane',evidence:'seal',symbol:'✦',speech:'An owl stamped in burgundy wax. This invitation belongs at The Nightjar. Keep following your shared case.'},
 {id:'cat',x:730,y:520,name:'Miso',place:'Professional café napper',symbol:'♡',speech:'Mrrp. Miso opens one eye, then curls up beside the warm café window. Even detectives can take a little break.'}
];
let app,root,canvas,ctx,bg,viewW=1100,viewH=700,pos,face='down',keys=new Set(),touches=new Map(),dialogue=null,frame,last=0,alive=false,steps=0,near=null,lastStore=0,peerDraw=null,observer,restingPos=null;
const atlas=new Image();atlas.src='assets/nightjar-atlas.webp';
const martaSprite=new Image();martaSprite.src='assets/marta-chibi.webp';
const jillSprite=new Image();jillSprite.src='assets/jill-chibi.webp';
const propsAtlas=new Image();propsAtlas.src='assets/town-props.webp';
const dutchBuildings=new Image();dutchBuildings.src='assets/dutch-buildings.webp';
const dutchProps=new Image();dutchProps.src='assets/dutch-props.webp';
const crops=[[0,0,512,512],[512,0,512,512],[1024,0,512,512],[0,512,512,512],[512,512,512,512],[1024,512,512,512]];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const seed=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
const quest=()=>stages[app.state.stage]||stages.prologue;
const evidence=()=>app.state.world?.evidence||[];
const blocked=()=>!!document.querySelector('.modal-backdrop,.cozy-page-overlay');
const keyFor=a=>'afterhours_world_v3_'+(app.mode==='online'?app.roomId:'local')+'_'+a;
function readPos(a){try{const p=JSON.parse(localStorage.getItem(keyFor(a))||'null');if(p&&G.safe(p.x,p.y))return p;}catch{}return {...G.spawn[a]};}
function remember(){if(!app||!pos)return;try{localStorage.setItem(keyFor(app.actor),JSON.stringify({...pos,facing:face}))}catch{}}
function mount(el,current){
 unmount();if(!el||!current.state)return;root=el;app=current;pos=readPos(app.actor);face=pos.facing||'down';restingPos=readPos(app.actor==='jill'?'marta':'jill');
 root.innerHTML=`<div class="night-game"><canvas id="ov-canvas" tabindex="0" aria-label="Rainlight City. Move with WASD or arrow keys. E to interact. J journal, B bag, Escape closes dialogs."></canvas>
 <header class="night-header"><div class="night-brand">After Hours <span>☾</span><small>A DETECTIVE JOURNEY FOR TWO</small></div><nav aria-label="Game menu"><button data-ov-nav="case"><span>▤</span>Case</button><button data-ov-nav="bag"><span>♧</span>Bag</button><button data-ov-nav="shop"><span>🎟</span>Rewards</button><button data-ov-settings aria-label="Settings"><span>⚙</span>Menu</button></nav></header>
 <aside class="night-quest"><small>CHAPTER 01 · THE MISSING INVITATION</small><strong id="ov-quest-title"></strong><span id="ov-quest-hint"></span><button data-ov-guide>Show me the way ↗</button></aside>
 <div class="night-location" id="ov-location">THE NIGHTJAR <span>11:47 PM</span></div>
 <div class="night-status"><span id="ov-connection"></span><span>${app.actor==='jill'?'Jill':'Marta'} · Lv ${1+Math.floor(app.state.xp[app.actor]/175)}</span><span>◈ ${app.state.coins[app.actor]} <small>coins</small></span><span>✦ ${app.state.xp[app.actor]} <small>XP</small></span><button ${app.mode==='local'?'data-action="switch-actor"':'data-action="modal-invite"'}>${app.mode==='local'?'⇄ Switch':'♡ Invite'}</button></div>
 <div class="night-help">WASD / ↑↓←→ <b>Move</b> · E <b>Talk</b> · B <b>Bag</b></div>
 <button id="ov-near" class="night-interact" data-ov-interact hidden></button>
 <div class="night-touch" aria-label="Touch movement"><button data-dir="up" aria-label="Move up">↑</button><button data-dir="left" aria-label="Move left">←</button><button data-dir="down" aria-label="Move down">↓</button><button data-dir="right" aria-label="Move right">→</button></div>
 <button class="night-touch-talk" data-ov-interact>Talk <small>E</small></button>
 <section id="ov-dialogue" class="night-dialogue" role="dialog" aria-modal="true" aria-label="Character dialogue" hidden></section><div id="ov-whisper" role="status"></div></div>`;
 canvas=root.querySelector('canvas');ctx=canvas.getContext('2d',{alpha:false});if(!ctx){root.textContent='Your browser needs Canvas 2D to explore Rainlight City.';return;}
 resize();observer=new ResizeObserver(resize);observer.observe(root);
 bg=document.createElement('canvas');bg.width=W;bg.height=H;const main=ctx;ctx=bg.getContext('2d');drawGround();ctx=main;
 root.addEventListener('click',onClick);root.addEventListener('pointerdown',onDown);root.addEventListener('pointerup',onUp);root.addEventListener('pointercancel',onUp);root.addEventListener('lostpointercapture',onUp);
 document.addEventListener('keydown',onKey);document.addEventListener('keyup',onKeyUp);window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
 alive=true;last=performance.now();updateUI();frame=requestAnimationFrame(tick);
}
function unmount(){if(alive)remember();alive=false;cancelAnimationFrame(frame);observer?.disconnect();keys.clear();touches.clear();document.removeEventListener('keydown',onKey);document.removeEventListener('keyup',onKeyUp);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);if(root){root.removeEventListener('click',onClick);root.removeEventListener('pointerdown',onDown);root.removeEventListener('pointerup',onUp);root.removeEventListener('pointercancel',onUp);root.removeEventListener('lostpointercapture',onUp);}root=null;canvas=null;ctx=null;app=null;dialogue=null;peerDraw=null;}
function update(current){app={...app,...current};updateUI();}
function updateUI(){if(!root)return;root.querySelector('#ov-quest-title').textContent=quest()[0];root.querySelector('#ov-quest-hint').textContent=quest()[1];const stats=root.querySelector('.night-status');if(stats){stats.querySelectorAll('span')[1].textContent=(app.actor==='jill'?'Jill':'Marta')+' · Lv '+(1+Math.floor(app.state.xp[app.actor]/175));stats.querySelectorAll('span')[2].innerHTML='◈ '+app.state.coins[app.actor]+' <small>coins</small>';stats.querySelectorAll('span')[3].innerHTML='✦ '+app.state.xp[app.actor]+' <small>XP</small>';}}
function resize(){if(!canvas)return;const r=root.getBoundingClientRect(),scale=r.width<700?.83:Math.max(.9,Math.min(1.25,r.width/1250));viewW=r.width/scale;viewH=r.height/scale;const dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);ctx?.setTransform(dpr*scale,0,0,dpr*scale,0,0);}
function blur(){keys.clear();touches.clear();remember();root?.querySelectorAll('.holding').forEach(b=>b.classList.remove('holding'));}
function onDown(e){const b=e.target.closest('[data-dir]');if(!b||blocked()||dialogue)return;e.preventDefault();b.setPointerCapture(e.pointerId);touches.set(e.pointerId,b.dataset.dir);b.classList.add('holding');}
function onUp(e){touches.delete(e.pointerId);e.target.closest('[data-dir]')?.classList.remove('holding');}
function onKeyUp(e){keys.delete(e.key.toLowerCase());}
function onKey(e){if(!alive||blocked()||e.target.matches('input,textarea,select')||e.target.isContentEditable)return;const k=e.key.toLowerCase();if(dialogue){if(k==='escape'||k==='e'){e.preventDefault();if(!e.repeat)closeDialogue();}if(k==='tab'){const bs=[...root.querySelectorAll('#ov-dialogue button')];if(e.shiftKey&&document.activeElement===bs[0]){e.preventDefault();bs.at(-1)?.focus();}else if(!e.shiftKey&&document.activeElement===bs.at(-1)){e.preventDefault();bs[0]?.focus();}}return;}
 if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','e',' ','b','j'].includes(k))e.preventDefault();
 if(e.repeat&&['e',' ','b','j'].includes(k))return;
 if(k==='e'||k===' '){interact();return;}if(k==='b'||k==='j'){app.onOpen(k==='b'?'bag':'case');return;}keys.add(k);}
function onClick(e){const b=e.target.closest('button');if(!b)return;if(b.dataset.ovNav){blur();app.onOpen(b.dataset.ovNav);}else if(b.hasAttribute('data-ov-settings'))app.onSettings();else if(b.hasAttribute('data-ov-close'))closeDialogue();else if(b.hasAttribute('data-ov-interact'))interact();else if(b.hasAttribute('data-ov-guide')){guideUntil=performance.now()+12000;whisper('Follow the golden trail to your next lead.');}else if(b.dataset.collect){const id=b.dataset.collect;closeDialogue();app.onCollect(id);}}
function whisper(message){const el=root?.querySelector('#ov-whisper');if(!el)return;el.textContent=message;el.classList.add('show');setTimeout(()=>el.isConnected&&el.classList.remove('show'),3500);}
function closest(){return spots.filter(s=>dist(s,pos)<100).sort((a,b)=>dist(a,pos)-dist(b,pos))[0];}
function interact(){if(blocked())return;if(dialogue){closeDialogue();return;}const s=closest();if(s)openDialogue(s);else whisper('Walk closer to a character or a sparkling clue.');}
function closeDialogue(){dialogue=null;const el=root?.querySelector('#ov-dialogue');if(el){el.hidden=true;el.innerHTML='';}canvas?.focus({preventScroll:true});}
function openDialogue(s){dialogue=s.id;blur();const active=quest()[2]===s.id;let speech=s.speech,cta='',dest='case';
 if(s.id==='nightjar'){speech=app.state.stage==='prologue'?'Welcome to The Nightjar, Jill and Marta. An invitation vanished at 11:47. Someone left two halves of a message. Shall we open the case together?':'Every choice tells a story. Answer for yourself, then guess what your partner would choose. The truth appears when both of you are ready.';cta=active?'Open the investigation':'Review the case';}
 if(s.id==='market'){speech='A clue travelled from a Taiwanese night market to a Polish Christmas table. Take turns being the detective and the local guide.';cta=active?'Investigate the culture clues':'See the current lead';}
 if(s.id==='station'){speech='One of you has the message. The other has the key. Share your clues in the field journal to unlock this old station.';cta=active?'Examine the lock':'See the current lead';}
 if(s.id==='rewards'){speech=app.state.stage==='finale'?'You found the invitation! Turn your coins into a coffee, a drink, or a little adventure for your partner.':'A little promise is waiting at the end of your case. Your existing vouchers are always kept safe in your bag.';cta='Browse rewards';dest='shop';}
 if(s.id==='notes'){speech='Leave your partner a clue, a theory, or a little hello. This journal travels with your shared case.';cta='Write a field note';dest='notes';}
 const collected=s.evidence&&evidence().includes(s.evidence);
 const el=root.querySelector('#ov-dialogue');el.innerHTML=`<div class="dialogue-portrait">${s.art!=null?`<span class="atlas-portrait portrait-${s.art}"></span>`:`<span>${s.symbol}</span>`}</div><div class="dialogue-copy"><small>${s.place}</small><h2>${s.name}</h2><p>${speech}</p><div class="dialogue-actions">${s.evidence?`<button data-collect="${s.evidence}" ${collected?'disabled':''}>${collected?'✓ In your bag':'Collect evidence'}</button>`:cta?`<button data-ov-nav="${dest}">${cta} →</button>`:''}<button data-ov-close>${s.id==='cat'?'Let Miso sleep':'Keep exploring'}</button></div></div><button class="dialogue-close" data-ov-close aria-label="Close dialogue">×</button>`;el.hidden=false;el.querySelector('button:not([disabled])')?.focus({preventScroll:true});}
function camera(){return {x:clamp(pos.x-viewW*.5,-Math.max(0,(viewW-W)/2),Math.max(0,W-viewW)),y:clamp(pos.y-viewH*.60,-Math.max(0,(viewH-H)/2),Math.max(0,H-viewH))};}
let guideUntil=0;
function tick(now){if(!alive)return;const dt=Math.min((now-last)/1000,.05);last=now;let dx=0,dy=0;const held=new Set(touches.values());if(!dialogue&&!blocked()){dx=Number(keys.has('d')||keys.has('arrowright')||held.has('right'))-Number(keys.has('a')||keys.has('arrowleft')||held.has('left'));dy=Number(keys.has('s')||keys.has('arrowdown')||held.has('down'))-Number(keys.has('w')||keys.has('arrowup')||held.has('up'));}
 const next=G.move(pos,dx,dy,dt),walking=dist(next,pos)>.01;pos=next;if(walking){steps+=dt;face=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');}if(now-lastStore>1500){remember();lastStore=now;}
 app.movement?.publish({...pos,facing:face,walking});const network=app.movement?.snapshot(now);let peer=network?.peer;
 if(app.mode==='local'){const a=app.actor==='jill'?'marta':'jill';peer={...restingPos,actor:a,facing:'down',walking:false};}
 if(peer){if(!peerDraw||peerDraw.actor!==peer.actor)peerDraw={...peer};const amount=1-Math.exp(-dt*13);peerDraw.x+=(peer.x-peerDraw.x)*amount;peerDraw.y+=(peer.y-peerDraw.y)*amount;peerDraw.walking=peer.walking;peerDraw.facing=peer.facing;}else peerDraw=null;
 canvas.dataset.x=String(Math.round(pos.x));canvas.dataset.y=String(Math.round(pos.y));near=closest();const tip=root.querySelector('#ov-near');tip.hidden=!near||!!dialogue||blocked();tip.textContent=near?`E · ${near.evidence?'Inspect':near.id==='cat'?'Say hello to':'Talk to'} ${near.name}`:'';
 root.querySelector('#ov-connection').textContent=app.mode==='local'?'● Same-device adventure':network?.status==='connected'?(peer?'● Together online':'◌ Waiting for your partner'):'◌ '+(network?.status==='unavailable'?'Movement unavailable':'Reconnecting…');
 const closestPlace=G.buildings.slice().sort((a,b)=>dist(pos,{x:a.x+a.w/2,y:a.y+a.h})-dist(pos,{x:b.x+b.w/2,y:b.y+b.h}))[0];root.querySelector('#ov-location').innerHTML=closestPlace.label.toUpperCase()+' <span>11:47 PM</span>';
 draw(now,walking);frame=requestAnimationFrame(tick);
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
function fillRound(x,y,w,h,r,c){ctx.beginPath();ctx.fillStyle=c;ctx.roundRect(x,y,w,h,r);ctx.fill()}
function oval(x,y,rx,ry,c){ctx.beginPath();ctx.fillStyle=c;ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
function ball(x,y,r,c){ctx.beginPath();ctx.fillStyle=c;ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function line(x,y,x2,y2,color,width=2){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
function textLabel(v,x,y,size=12,color='#fff1de'){ctx.fillStyle=color;ctx.textAlign='center';ctx.font='bold '+size+'px Georgia,serif';ctx.fillText(v,x,y)}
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
function asset(index,x,y,w,h,sheet=atlas){if(!sheet.complete||!sheet.naturalWidth)return false;const c=crops[index],sx=sheet.naturalWidth/1536,sy=sheet.naturalHeight/1024;ctx.drawImage(sheet,c[0]*sx,c[1]*sy,c[2]*sx,c[3]*sy,x,y,w,h);return true;}
function glow(x,y,r,color='#f8ba6660'){const g=ctx.createRadialGradient(x,y,2,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#eeb86a00');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
function drawGround(){
 // Dutch clinker paving, quieter stone sidewalks and a real impassable canal.
 rect(0,0,W,H,'#4c5050');
 for(let y=0;y<H;y+=11)for(let x=0;x<W;x+=27){const n=seed(x,y),road=(y>540&&y<785)||(x>390&&x<680&&y>450)||(x>1300&&x<1540&&y>415)||(y>930&&y<1080);const colors=road?['#775b57','#85635a','#6d5655','#8b6c62']:['#676b67','#72736c','#5e6663','#77776f'];fillRound(x+(y%22?13:0),y,24,8,1.5,colors[Math.floor(n*4)]);if(n>.87)line(x+2,y+1,x+19,y+1,'#dac1a323',1);}
 for(const x of [865,1080]){rect(x,0,24,H,'#a39b86');for(let y=0;y<H;y+=31)line(x,y,x+24,y,'#575b57',2);}
 rect(898,0,164,H,'#514c4a');rect(910,0,140,H,'#1c414b');
 for(let y=0;y<H;y+=13){const n=seed(y,2);line(918+n*28,y,997+seed(y,8)*43,y,'#91bdb73a',1);if(n>.55){line(930,y+3,950+n*40,y+3,'#d9b77424',2);}}
 // Iron quay rails leave both existing bridge approaches open.
 for(const x of [900,1060])for(let y=25;y<H;y+=30){if((y>565&&y<740)||(y>930&&y<1080))continue;line(x,y,x,y+28,'#202c30',3);ball(x,y,3,'#b6ab8d');line(x,y+7,x,y+23,'#607072',1);}
 for(const y of [595,960]){const h=y===595?110:90;fillRound(878,y+8,204,h,8,'#101f2f66');fillRound(878,y,204,h,6,'#a99580');for(let row=0;row<h;row+=12)for(let col=0;col<200;col+=27)fillRound(882+col+(row%24?8:0),y+row+2,23,8,1,'#8c7870');for(const edge of [y,y+h]){line(875,edge,1085,edge,'#dac4a4',7);line(878,edge-12,1082,edge-12,'#28373b',3);for(let i=0;i<9;i++)line(880+i*25,edge-12,880+i*25,edge+2,'#28373b',3);for(const px of [880,1080]){fillRound(px-6,edge-17,12,24,2,'#887568');ball(px,edge-19,5,'#dcc8a3');}}}
 for(const b of G.buildings){fillRound(b.x-15,b.y+b.h-20,b.w+30,55,3,'#a39b8c');for(let i=0;i<20;i++){const x=b.x+seed(i,b.x)*b.w,y=b.y+b.h+seed(i,5)*75;oval(x,y,2.5,1.5,'#c29a5d70');}}
}
function drawBuilding(b){oval(b.x+b.w/2+15,b.y+b.h,b.w*.48,35,'#111c2980');
 if(asset(b.id==='rewards'?3:b.atlas,b.x,b.y,b.w,b.h,dutchBuildings))return;
 fillRound(b.x+20,b.y+70,b.w-40,b.h-75,8,'#7a5b68');fillRound(b.x,b.y+90,b.w,65,8,'#793c50');textLabel(b.label,b.x+b.w/2,b.y+125,30,'#f5d3a0');
 for(let x=b.x+45;x<b.x+b.w-45;x+=100){fillRound(x,b.y+180,65,130,30,'#f6b969');line(x+32,b.y+183,x+32,b.y+305,'#594558',7);line(x,b.y+240,x+65,b.y+240,'#594558',6);}fillRound(b.x+b.w/2-30,b.y+b.h-100,60,100,18,'#453745');}
function drawProp(p){const {x,y}=p;oval(x+5,y+5,p.r*1.4,10,'#10222c66');
 const spec={tree:[0,205,210],lamp:[1,155,155],bench:[2,150,110],table:[3,150,130],planter:[5,90,85],bicycle:[3,125,95]}[p.kind];if(spec&&asset(spec[0],x-spec[1]/2,y-spec[2]+10,spec[1],spec[2],p.kind==='table'?propsAtlas:dutchProps))return;

 if(p.kind==='tree'){fillRound(x-8,y-65,16,70,7,'#61505a');for(let i=0;i<28;i++){const a=seed(i,x)*Math.PI*2,r=seed(i,y)*55;ball(x+Math.cos(a)*r,y-90+Math.sin(a)*r,22,i%3===0?'#657a69':i%3===1?'#425f55':'#526e60');if(i%4===0){ball(x+Math.cos(a)*r,y-85+Math.sin(a)*r,6,'#c49ab0');ball(x+Math.cos(a)*r+5,y-78+Math.sin(a)*r,4,'#f0b7c2');}}}
 if(p.kind==='lamp'){fillRound(x-4,y-105,8,110,3,'#34313e');fillRound(x-13,y-135,26,35,7,'#eac084');line(x-18,y-137,x+18,y-137,'#322e3a',6);line(x-12,y-104,x+12,y-104,'#322e3a',5);}
 if(p.kind==='bench'){for(let i=0;i<4;i++)fillRound(x-40,y-45+i*10,80,7,3,'#ac7d68');line(x-30,y-40,x-30,y+6,'#30343b',6);line(x+30,y-40,x+30,y+6,'#30343b',6);}
 if(p.kind==='table'){line(x-13,y-25,x-20,y+5,'#493e49',6);line(x+13,y-25,x+20,y+5,'#493e49',6);oval(x,y-30,35,18,'#a67c68');oval(x+9,y-33,9,4,'#e6cdb7');fillRound(x+4,y-44,10,10,2,'#e8d4c1');}
}
function person(x,y,role,walking,facing,time,label,small=false){const h=small?91:110,w=h*.78;oval(x,y+2,23,8,'#0c142875');const bob=walking?Math.sin(time/95)*2:Math.sin(time/800)*.5;ctx.save();if(facing==='left'){ctx.translate(x*2,0);ctx.scale(-1,1);}const playerSprite=role==='jill'?jillSprite:martaSprite;if(!small&&playerSprite.complete&&playerSprite.naturalWidth){ctx.drawImage(playerSprite,x-h/2,y-h+bob,h,h);}else if(!asset(role==='jill'?3:4,x-w/2,y-h+bob,w,h)){sprite(x,y,role,walking,time/1000,.85);}ctx.restore();if(label){fillRound(x-36,y+12,72,22,11,'#172334dc');textLabel(label,x,y+27,12,'#f5ddbb');}}
function drawSpot(s,time){if(s.art!=null){if(s.art===5){if(!asset(5,s.x-43,s.y-100,86,100))owl(s.x,s.y);}else person(s.x,s.y,s.art===3?'jill':'marta',false,'down',time,null,true);}
 else if(s.id==='cat'){if(propsAtlas.complete&&propsAtlas.naturalWidth)return;oval(s.x,s.y-8,20,10,'#d3a789');ball(s.x+17,s.y-18,10,'#e6c3a3');ctx.beginPath();ctx.moveTo(s.x+10,s.y-23);ctx.lineTo(s.x+10,s.y-33);ctx.lineTo(s.x+18,s.y-25);ctx.fillStyle='#d3a789';ctx.fill();}
 else if(s.evidence){if(evidence().includes(s.evidence))return;glow(s.x,s.y,40,'#f8c37470');textLabel(s.symbol,s.x,s.y-8+Math.sin(time/350)*3,25,'#ffe0a2');}
 else{if(asset(4,s.x-48,s.y-92,96,100,dutchProps))return;fillRound(s.x-4,s.y-25,8,28,2,'#684b50');fillRound(s.x-23,s.y-66,46,42,3,'#8f6559');fillRound(s.x-18,s.y-61,36,30,2,'#ebc99e');textLabel('✎',s.x,s.y-39,22,'#674851');}
 if(s.id===quest()[2]){const y=s.y-125+Math.sin(time/400)*4;ball(s.x,y,15,'#ffe6b9');textLabel('!',s.x,y+6,20,'#704752');}
 if(near?.id===s.id){ctx.strokeStyle='#eed3a3';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(s.x,s.y+4,30,12,0,0,Math.PI*2);ctx.stroke();}}
function draw(time,walking){
 const c=camera();rect(0,0,viewW,viewH,'#1c2c3c');ctx.save();ctx.translate(-c.x,-c.y);ctx.drawImage(bg,0,0);
 if(time<guideUntil){const s=spots.find(s=>s.id===quest()[2]);let points=[pos];if((pos.x<900)!==(s.x<900))points.push({x:pos.x<900?855:1105,y:650},{x:s.x<900?855:1105,y:650});points.push({x:s.x,y:s.y+60});ctx.beginPath();ctx.moveTo(pos.x,pos.y);for(const p of points.slice(1))ctx.lineTo(p.x,p.y);ctx.strokeStyle='#f6d898b0';ctx.lineWidth=3;ctx.setLineDash([4,13]);ctx.stroke();ctx.setLineDash([]);}
 const entities=[...G.buildings.map(b=>({y:b.y+b.h,draw:()=>drawBuilding(b)})),...G.props.map(p=>({y:p.y,draw:()=>drawProp(p)})),...spots.map(s=>({y:s.y,draw:()=>drawSpot(s,time)})),{y:pos.y,draw:()=>person(pos.x,pos.y,app.actor,walking,face,time,app.actor==='jill'?'Jill · you':'Marta · you')}];if(peerDraw)entities.push({y:peerDraw.y,draw:()=>person(peerDraw.x,peerDraw.y,peerDraw.actor,peerDraw.walking,peerDraw.facing,time,(peerDraw.actor==='jill'?'Jill':'Marta')+(app.mode==='local'?' · resting':''))});entities.sort((a,b)=>a.y-b.y).forEach(e=>e.draw());
 for(const p of G.props.filter(p=>p.kind==='lamp'))glow(p.x,p.y-115,130);for(const b of G.buildings)glow(b.x+b.w/2,b.y+b.h-30,160,'#f5b55b25');
 // Hanging café lights, each separate from architecture.
 ctx.beginPath();ctx.moveTo(150,430);ctx.quadraticCurveTo(480,550,850,430);ctx.strokeStyle='#c5a28a';ctx.lineWidth=2;ctx.stroke();for(let i=0;i<15;i++){let t=i/14,x=150+700*t,y=430+240*t*(1-t);ball(x,y,3,'#ffe2ab');glow(x,y,18);}
 // Slow, deterministic drifting fireflies. Reduced motion removes the drift.
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;for(let i=0;i<25;i++){const x=seed(i,42)*W+(!reduced?Math.sin(time/2000+i)*14:0),y=seed(i,99)*H;ball(x,y,1.5,'#f8daa686');}
 ctx.restore();const v=ctx.createRadialGradient(viewW/2,viewH/2,viewW*.15,viewW/2,viewH/2,viewW*.75);v.addColorStop(0,'#10172700');v.addColorStop(1,'#10172780');ctx.fillStyle=v;ctx.fillRect(0,0,viewW,viewH);
}
window.AfterHoursWorld={mount,unmount,update,snapshot:()=>pos?{...pos,facing:face,near:near?.id}:null};
})();
