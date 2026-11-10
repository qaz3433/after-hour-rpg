const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const G=require('../world-core.js');
const pause=()=>new Promise(r=>setTimeout(r,8));
function bus(){const channels=[];return {channels,client:{channel(topic,config){const c={topic,config,handlers:[],presenceState:()=>Object.fromEntries(channels.filter(v=>!v.closed&&v.topic===topic).map(v=>[v.config.config.presence.key,[{}]])),on(type,filter,fn){this.handlers.push({type,filter,fn});return this;},subscribe(fn){this.statusCallback=fn;fn('SUBSCRIBED');return this;},track:async()=>{},send:async function(msg){if(this.failOnce){this.failOnce=false;return 'timed out';}this.last=msg;for(const v of channels.filter(v=>v!==this&&!v.closed&&v.topic===topic)){for(const h of v.handlers)if(h.type==='broadcast')h.fn({payload:msg.payload});}return 'ok';}};channels.push(c);return c;},removeChannel(c){c.closed=true;for(const v of channels)for(const h of v.handlers)if(h.type==='presence')h.fn();}}};}
function api(){const ctx={crypto:globalThis.crypto,TextEncoder,TextDecoder,btoa,atob,performance,AfterHoursGeometry:G};ctx.window=ctx;vm.runInNewContext(fs.readFileSync('multiplayer.js','utf8'),ctx);return ctx.AfterHoursMovement;}
async function connected(...links){for(let i=0;i<100&&!links.every(l=>l.status==='connected');i++)await pause();assert.ok(links.every(l=>l.status==='connected'));}
test('two encrypted peers receive positions without sharing state; other rooms cannot decrypt',async()=>{
 const a=api(),b=bus(),j=a.connect(b.client,'test-room-one','jill'),m=a.connect(b.client,'test-room-one','marta'),outsider=a.connect(b.client,'test-room-two','marta');await connected(j,m,outsider);
 await j.publish({x:505,y:625,facing:'right',walking:true},1000);await pause();assert.equal(m.snapshot().peer.x,505);assert.equal(outsider.snapshot().peer,null);assert.ok(!JSON.stringify(j.channel.last).includes('jill'));await outsider.receive(j.channel.last.payload);assert.equal(outsider.peer,null);
 const oldPacket=j.channel.last.payload;await j.publish({x:520,y:625,facing:'right',walking:true},1200);await pause();await m.receive(oldPacket);assert.equal(m.peer.x,520);
 await m.receive({iv:'bad',body:'bad'});assert.equal(m.peer.x,520);
 j.close();assert.equal(m.peer,null);m.close();outsider.close();assert.ok(b.channels.every(c=>c.closed));
});
test('send failure recovers and silent peers expire',async()=>{
 const a=api(),b=bus(),j=a.connect(b.client,'retry-room','jill'),m=a.connect(b.client,'retry-room','marta');await connected(j,m);j.channel.failOnce=true;await j.publish({x:505,y:625,facing:'down',walking:true},1000);assert.equal(j.status,'reconnecting');await j.publish({x:505,y:625,facing:'down',walking:true},1200);await pause();assert.equal(j.status,'connected');assert.ok(m.peer);assert.equal(m.snapshot(m.peer.receivedAt+7000).peer,null);j.close();m.close();
});
test('closing before crypto initialization never creates a late channel',async()=>{const a=api(),b=bus(),link=a.connect(b.client,'closed-room','jill');link.close();await pause();assert.equal(b.channels.length,0);});
