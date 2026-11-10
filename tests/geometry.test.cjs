const {test}=require('node:test');const assert=require('node:assert/strict');const G=require('../world-core.js');
test('building, props, canal and world edges block movement; bridges stay open',()=>{
 for(const b of G.buildings)assert.equal(G.safe(b.x+b.w/2,b.y+b.h-30),false);
 for(const p of G.props)assert.equal(G.safe(p.x,p.y),false);
 assert.equal(G.safe(980,800),false);assert.equal(G.safe(980,650),true);assert.equal(G.safe(980,1000),true);assert.equal(G.safe(-1,100),false);assert.equal(G.safe(NaN,100),false);
});
test('diagonal motion is normalized and long frames cannot tunnel across canal',()=>{const p={x:700,y:700};const a=G.move(p,1,0,.05),b=G.move(p,1,1,.05);assert.ok(Math.abs(Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))<1e-8);const q=G.move({x:880,y:850},1,0,20);assert.equal(q.x,880);});
test('all NPCs and evidence can be reached from spawn using collision geometry',()=>{
 const step=10,key=(x,y)=>x+','+y,queue=[[500,630]],seen=new Set([key(500,630)]);
 for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of [[step,0],[-step,0],[0,step],[0,-step]]){const nx=x+dx,ny=y+dy,k=key(nx,ny);if(!seen.has(k)&&G.safe(nx,ny)){seen.add(k);queue.push([nx,ny]);}}}
 for(const [x,y] of [[490,555],[1500,540],[1430,1170],[620,1100],[835,755],[785,480],[1130,790],[1600,735]])assert.ok(queue.some(([px,py])=>Math.hypot(x-px,y-py)<90),'unreachable '+x+','+y);
});
