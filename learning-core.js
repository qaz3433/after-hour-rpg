/* Additive schema-1 learning progress. No database migration or daily reset. */
(function(root){
'use strict';
const actors=['jill','marta'];
function dayKey(now=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);}
function released(data,day=dayKey()){return data.episodes.filter(e=>e.date<=day).sort((a,b)=>b.date.localeCompare(a.date));}
function wordCount(text){return (String(text||'').match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)||[]).length;}
function grade(ep,answer){return {questions:ep.questions.map((q,i)=>Number.isInteger(answer?.choices?.[i])&&answer.choices[i]===q.answer),order:Array.isArray(answer?.order)&&answer.order.length===ep.order.solution.length&&ep.order.solution.every((v,i)=>answer.order[i]===v)};}
function progress(state,id){return state.learning?.episodes?.[id]||{};}
function count(state,actor){return Object.values(state.learning?.episodes||{}).filter(e=>e[actor]?.completedAt).length;}
function finish(state,ep,actor,answer,now=new Date()){
 if(!actors.includes(actor)||ep.date>dayKey(now))return false;
 const result=grade(ep,answer),writing=String(answer?.writing||'').trim();
 if(!result.questions.every(Boolean)||!result.order||wordCount(writing)<15||writing.length>1200||progress(state,ep.id)[actor]?.completedAt)return false;
 state.learning??={};state.learning.episodes??={};const entry=state.learning.episodes[ep.id]??={};
 entry[actor]={completedAt:now.toISOString(),choices:[...answer.choices],order:[...answer.order],writing};
 state.coins[actor]+=40;state.xp[actor]+=50;
 if(actors.every(a=>entry[a]?.completedAt)&&!entry.teamAwarded){for(const a of actors){state.coins[a]+=15;state.xp[a]+=15;}entry.teamAwarded=true;}
 return true;
}
function reply(state,ep,actor,text,now=new Date()){
 const entry=progress(state,ep.id),partner=actor==='jill'?'marta':'jill',value=String(text||'').trim();
 if(!actors.includes(actor)||ep.date>dayKey(now)||!entry[partner]?.completedAt||wordCount(value)<5||value.length>600)return false;
 entry.replies??={};if(entry.replies[actor]?.text===value)return false;entry.replies[actor]={text:value,at:now.toISOString()};return true;
}
function validate(data){
 const errors=[],ids=new Set(),dates=new Set();if(data.version!==1||!Array.isArray(data.episodes)||!data.episodes.length)return ['Invalid episode collection'];
 for(const e of data.episodes){
  if(!/^[a-z0-9-]+$/.test(e.id)||ids.has(e.id))errors.push('Invalid/duplicate id '+e.id);ids.add(e.id);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(e.date)||Number.isNaN(Date.parse(e.date))||dates.has(e.date))errors.push('Invalid/duplicate date '+e.id);dates.add(e.date);
  if(!e.title||!e.place||!e.npc||wordCount(e.story)<60||!e.clues?.jill||!e.clues?.marta||e.clues.jill===e.clues.marta||!e.reveal)errors.push('Missing story/clues '+e.id);
  if(!Array.isArray(e.questions)||e.questions.length!==2||e.questions.some(q=>!q.prompt||q.options?.length!==4||new Set(q.options).size!==4||!Number.isInteger(q.answer)||q.answer<0||q.answer>3||!q.why||!q.zh))errors.push('Invalid questions '+e.id);
  const o=e.order;if(!o||o.chunks?.length<3||o.solution?.length!==o.chunks?.length||new Set(o.solution).size!==o.chunks.length||o.solution.some(i=>!Number.isInteger(i)||i<0||i>=o.chunks.length)||o.solution.map(i=>o.chunks[i]).join(' ')!==o.sentence||!o.why||!o.zh)errors.push('Invalid order task '+e.id);
  if(!e.language?.phrase||!e.language?.meaning||!e.language?.example||!e.writing?.prompt||!e.writing?.starter||!e.writing?.stretch||wordCount(e.writing?.model)<15)errors.push('Missing learning scaffolds '+e.id);
 }
 return errors;
}
const api={dayKey,released,wordCount,grade,progress,count,finish,reply,validate};if(typeof module!=='undefined')module.exports=api;else root.AfterHoursLearningCore=api;
})(typeof window!=='undefined'?window:globalThis);
