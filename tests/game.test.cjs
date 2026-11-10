const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');
function harness(save,english=false){
 const values=new Map(),storage=new Map();const listeners={};
 const elem=id=>{if(!values.has(id))values.set(id,{id,value:'',innerHTML:'',style:{},classList:{add(){},remove(){}},focus(){},addEventListener(k,fn){listeners[k]=fn;},getClientRects(){return [1]}});return values.get(id);};
 if(save){storage.set('missing_invitation_v1',JSON.stringify(save));storage.set('missing_invitation_mode','local');}
 const document={readyState:'complete',activeElement:null,querySelector:sel=>sel==='#app'||sel==='#toast'||values.has(sel.slice(1))?elem(sel.slice(1)):null,querySelectorAll:()=>[],getElementById:id=>values.get(id),addEventListener(){}};
 const context={document,console,structuredClone,crypto:globalThis.crypto,Date,Math,JSON,URL,URLSearchParams,location:{search:'',href:'https://test.local/'},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},setTimeout:()=>0,clearTimeout(){},setInterval:()=>1,clearInterval(){},confirm:()=>true};context.window=context;context.window.scrollTo=()=>{};
 let code=fs.readFileSync('game.js','utf8').replace('window.AfterHoursTest={getState:', 'window.TestHooks={commit,initialState,collectEvidence,renderBag,setOnline(client){sb=client;mode="online";roomId="test-room";revision=0;},getRevision:()=>revision};window.AfterHoursTest={getState:');
 if(english){context.AfterHoursEnglishData=require('../content/english-cases.json');vm.runInNewContext(fs.readFileSync('learning-core.js','utf8'),context);vm.runInNewContext(fs.readFileSync('learning.js','utf8'),context);}
 vm.runInNewContext(code,context);
 return {ctx:context,storage,values,elem,state:()=>context.AfterHoursTest.getState(),action:async(action,rest={})=>{await listeners.click({target:{closest:()=>({dataset:{action,...rest}})}})}};
}
test('old schema-1 save, rewards and unknown extension fields survive upgrade',async()=>{
 let h=harness();const saved=h.ctx.TestHooks.initialState();saved.coins.jill=237;saved.xp.marta=350;saved.stage='finale';saved.notes.push({by:'jill',text:'Keep me',stage:'mind',at:1});saved.vouchers.push({id:'old-ticket',type:'coffee',issuer:'jill',holder:'marta',status:'issued',createdAt:1});saved.custom={keep:1};
 h=harness(saved);assert.deepEqual(JSON.parse(JSON.stringify(h.state())),JSON.parse(JSON.stringify(saved)));assert.equal(h.storage.get('afterhours_pre_v3_backup'),JSON.stringify(saved));await h.ctx.TestHooks.collectEvidence('petals');await h.ctx.TestHooks.collectEvidence('petals');const now=h.state();assert.equal(now.world.evidence.length,1);assert.equal(now.coins.jill,237);assert.deepEqual(JSON.parse(JSON.stringify(now.vouchers)),JSON.parse(JSON.stringify(saved.vouchers)));assert.equal(now.custom.keep,1);
});
test('chapter can be finished; blind reveal, awards and vouchers are idempotent',async()=>{
 const h=harness();await h.action('start-local');await h.action('start-chapter');
 for(let i=0;i<3;i++){
  if(h.ctx.AfterHoursTest.getActor()!=='jill')await h.action('switch-actor');
  await h.action('choose-mind',{kind:'own',index:'0'});await h.action('choose-mind',{kind:'guess',index:'1'});await h.action('submit-mind');assert.equal(h.state().mind[i].awarded,false);
  await h.action('switch-actor');await h.action('choose-mind',{kind:'own',index:'1'});await h.action('choose-mind',{kind:'guess',index:'0'});await h.action('submit-mind');const coins=JSON.stringify(h.state().coins);await h.action('submit-mind');assert.equal(JSON.stringify(h.state().coins),coins);await h.action('next-mind');
 }
 assert.equal(h.state().stage,'culture');
 for(const [i,answer] of [0,1,1,1,0,2].entries()){
  const target=i<3?'marta':'jill';if(h.ctx.AfterHoursTest.getActor()!==target)await h.action('switch-actor');
  await h.action('choose-culture',{index:String(answer)});await h.action('submit-culture');const coins=JSON.stringify(h.state().coins);await h.action('submit-culture');assert.equal(JSON.stringify(h.state().coins),coins);await h.action('next-culture');
 }
 assert.equal(h.state().stage,'puzzle');
 for(const answer of ['4317','NIGHTJAR']){h.elem('puzzle-answer').value='BAD';await h.action('submit-puzzle');assert.equal(h.state().puzzles[h.state().puzzleIndex].solved,false);h.elem('puzzle-answer').value=answer;await h.action('submit-puzzle');const coins=JSON.stringify(h.state().coins);await h.action('submit-puzzle');assert.equal(JSON.stringify(h.state().coins),coins);await h.action('next-puzzle');}
 assert.equal(h.state().stage,'finale');assert.equal(h.state().coins.jill,565);assert.equal(h.state().coins.marta,550);
 await h.action('buy-reward',{item:'coffee'});const voucher=h.state().vouchers[0];assert.equal(h.state().coins.jill,465);await h.action('request-voucher',{id:voucher.id});assert.equal(h.state().vouchers[0].status,'issued');await h.action('switch-actor');await h.action('request-voucher',{id:voucher.id});assert.equal(h.state().vouchers[0].status,'requested');await h.action('switch-actor');await h.action('confirm-voucher',{id:voucher.id});await h.action('confirm-voucher',{id:voucher.id});assert.equal(h.state().vouchers[0].status,'redeemed');assert.equal(h.state().coins.jill,465);
 await h.action('buy-reward',{item:'cafe'});const id=h.state().vouchers[1].id;await h.action('cancel-voucher',{id});await h.action('cancel-voucher',{id});assert.equal(h.state().coins.jill,465);
});
test('revision conflict preserves partner notes and awards only once',async()=>{
 const h=harness();await h.action('start-local');let latest=h.state(),calls=0;latest.notes.push({by:'marta',text:'Partner note'});
 h.ctx.TestHooks.setOnline({rpc:async(name,args)=>{if(name==='load_case')return {data:{state:latest,revision:1}};if(calls++===0)return {error:{message:'REVISION_CONFLICT'}};latest=args.p_next_state;return {data:{state:latest,revision:2}};}});
 await h.ctx.TestHooks.commit(d=>{d.coins.jill+=10;return true});assert.equal(h.state().notes[0].text,'Partner note');assert.equal(h.state().coins.jill,10);assert.equal(h.ctx.TestHooks.getRevision(),2);
});
test('concurrent chapter advancement cannot skip the next round',async()=>{
 const h=harness();await h.action('start-local');await h.action('start-chapter');let latest=h.state();latest.round=1;let saves=0;
 h.ctx.TestHooks.setOnline({rpc:async name=>name==='load_case'?{data:{state:latest,revision:1}}:(saves++,{error:{message:'REVISION_CONFLICT'}})});
 await h.ctx.TestHooks.commit(d=>{d.round++;return true});assert.equal(h.state().round,1);assert.equal(saves,1);
});

test('English UI submits to the existing shared save, unlocks shop and preserves role-specific drafts',async()=>{
 const h=harness(null,true),e=require('../content/english-cases.json').episodes[0];await h.action('start-local');await h.action('tab',{tab:'english'});await h.action('english-select',{episode:e.id});
 for(const [i,q] of e.questions.entries())await h.action('english-choice',{question:String(i),choice:String(q.answer)});
 for(const i of e.order.solution)await h.action('english-chunk',{chunk:String(i)});
 const writing='I think we should check the terrace first because the open door suggests that the customer may still be nearby.';h.ctx.AfterHoursEnglish.input({id:'english-writing',value:writing});
 await h.action('switch-actor');await h.action('switch-actor');await h.action('english-finish');
 assert.equal(h.state().learning.episodes[e.id].jill.writing,writing);assert.equal(h.state().coins.jill,40);assert.equal(h.state().stage,'prologue');
 await h.action('english-finish');assert.equal(h.state().coins.jill,40);
 await h.action('tab',{tab:'shop'});assert.match(h.elem('app').innerHTML,/SHOP OPEN/);
 await h.action('switch-actor');assert.match(h.elem('app').innerHTML,/COMPLETE ONE ENGLISH CASE/);
});
