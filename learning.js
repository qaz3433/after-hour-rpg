/* English cases use the same shared save and revision-safe commit as the main story. */
(()=>{
'use strict';
const C=window.AfterHoursLearningCore,data=window.AfterHoursEnglishData;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const name=a=>a==='jill'?'Jill':'Marta';
let scope='local',actor='jill',selected=null,state=null,draft=null,checked=false;
function key(){return 'afterhours_english_draft_v1:'+scope+':'+actor+':'+selected;}
function episode(){return data?.episodes.find(e=>e.id===selected);}
function loadDraft(){try{return JSON.parse(localStorage.getItem(key()))||{choices:[],order:[],writing:'',reply:''};}catch{return {choices:[],order:[],writing:'',reply:''};}}
function persist(){try{localStorage.setItem(key(),JSON.stringify(draft));}catch{}}
function openToday(){selected=null;checked=false;}
function count(s,a){return C.count(s,a);}
function render(current,who,roomScope='local'){
 const available=C.released(data),changed=scope!==roomScope||actor!==who;state=current;scope=roomScope;actor=who;
 if(!available.some(e=>e.id===selected)){selected=available[0]?.id||null;checked=false;}
 if(!selected)return '<h2>The first English case is on its way.</h2><p>Come back after the first release date.</p>';
 const e=episode(),entry=C.progress(state,e.id),mine=entry[actor],partner=actor==='jill'?'marta':'jill';draft=loadDraft();if(changed)checked=false;
 if(mine?.completedAt&&!draft.writing){draft={...draft,choices:mine.choices,order:mine.order,writing:mine.writing};}
 const g=C.grade(e,draft),stale=available[0].date<C.dayKey();
 const feedback=(good,why,zh)=>`<div class="english-feedback ${good?'correct':'retry'}">${good?'✓':'Try again ·'} ${esc(why)}<details><summary>中文提示</summary><p>${esc(zh)}</p></details></div>`;
 return `<section class="english-case"><div class="eyebrow">CANAL STORIES · ENGLISH · ${esc(e.date)}</div><h2>${esc(e.title)}</h2><p class="english-meta">B1–B2 core · B2–C1 stretch · about 10–15 min<br>${C.count(state,actor)} cases completed by ${name(actor)}</p>${stale?'<p class="note">You are reading the latest published case. More stories are being prepared; earlier cases remain available below.</p>':''}<details class="english-archive"><summary>Earlier cases &amp; your progress (${available.length})</summary><div>${available.map(x=>`<button class="btn ghost small" data-action="english-select" data-episode="${esc(x.id)}">${C.progress(state,x.id)[actor]?.completedAt?'✓ ':''}${esc(x.date)} · ${esc(x.title)}</button>`).join('')}</div><p>New dated cases unlock at midnight in Taipei for both players. Old cases stay available. Each case rewards each detective once.</p></details>
 <article class="text-card english-story"><div class="eyebrow">${esc(e.npc)} · ${esc(e.place)}</div><p>${esc(e.story)}</p><div class="english-clue"><strong>${name(actor)}’s clue</strong><p>${esc(e.clues[actor])}</p><small>Your partner has a different clue. Share it when you are both ready.</small></div></article>
 <details class="english-language"><summary>Useful English: ${esc(e.language.phrase)}</summary><p>${esc(e.language.meaning)}</p><p>${esc(e.language.example)}</p></details>
 <h3>1. Read the clues</h3>${e.questions.map((q,i)=>`<fieldset class="english-question"><legend>${esc(q.prompt)}</legend><div class="english-options">${q.options.map((option,j)=>`<button type="button" data-action="english-choice" data-question="${i}" data-choice="${j}" aria-pressed="${draft.choices[i]===j}" class="${draft.choices[i]===j?'selected':''}">${esc(option)}</button>`).join('')}</div>${checked||mine?feedback(g.questions[i],q.why,q.zh):''}</fieldset>`).join('')}
 <h3>2. Build the sentence</h3><p class="small-text muted">Tap the chunks in order. Think in groups of words.</p><div class="english-built" aria-live="polite">${draft.order.length?esc(draft.order.map(i=>e.order.chunks[i]).join(' ')):'Your sentence will appear here.'}</div><div class="english-chunks">${e.order.chunks.map((chunk,i)=>`<button data-action="english-chunk" data-chunk="${i}" ${draft.order.includes(i)?'disabled':''}>${esc(chunk)}</button>`).join('')}<button data-action="english-clear">Start again</button></div>${checked||mine?feedback(g.order,e.order.why,e.order.zh):''}
 <h3>3. Explain your theory</h3><p>${esc(e.writing.prompt)}</p><p class="english-starter">${esc(e.writing.starter)}</p><label for="english-writing" class="field-label">Your English note · at least 15 words</label><textarea id="english-writing" class="textarea" maxlength="1200" placeholder="Write two or three connected sentences…" ${mine?'readonly':''}>${esc(mine?.writing||draft.writing)}</textarea><p class="small-text muted">Writing is shared practice, not automatically graded English. The word count only checks that a note was added.</p><details class="english-language"><summary>B2–C1 stretch</summary><p>${esc(e.writing.stretch)}</p></details>
 <div class="btn-row"><button class="btn" data-action="english-check">Check my answers</button>${mine?'<span class="tag green">Completed · reward already saved</span>':'<button class="btn secondary" data-action="english-finish">Complete this case · +40 coins / +50 XP</button>'}</div>${checked&&!mine?'<p class="small-text muted">Correct both choices and the sentence, then add your note. You can retry without a penalty.</p>':''}
 ${mine?`<details class="english-language"><summary>Compare with an example</summary><p>${esc(e.writing.model)}</p><small>This is one possible response, not a correction of your writing.</small></details>`:''}
 <article class="text-card english-partner"><h3>${name(partner)}’s notebook</h3>${entry[partner]?.completedAt?`<p>${esc(entry[partner].writing)}</p><label class="field-label" for="english-reply">Reply with a reason or a follow-up question · 5+ words</label><textarea id="english-reply" class="textarea" maxlength="600">${esc(draft.reply||entry.replies?.[actor]?.text||'')}</textarea><button class="btn small" data-action="english-reply">Save my reply</button>`:`<p>${name(partner)} can complete this case later. Your own reward does not depend on waiting.</p>`}${entry.replies?.[partner]?`<blockquote>${esc(entry.replies[partner].text)}<br><small>— ${name(partner)}</small></blockquote>`:''}${entry.teamAwarded?`<div class="english-reveal"><strong>Case closed together · +15 coins / +15 XP each</strong><p>${esc(e.reveal)}</p></div>`:'<p class="small-text muted">When both detectives finish, the ending opens and each earns a one-time teamwork bonus.</p>'}</article></section>`;
}
function input(el){if(!draft)return;if(el.id==='english-writing'){draft.writing=el.value;persist();}if(el.id==='english-reply'){draft.reply=el.value;persist();}}
async function handle(button,ctx){
 const action=button.dataset.action;if(!action?.startsWith('english-'))return false;
 if(action==='english-select'){const e=data.episodes.find(x=>x.id===button.dataset.episode&&x.date<=C.dayKey());if(e){selected=e.id;checked=false;ctx.refresh();}return true;}
 const e=episode();if(!e||e.date>C.dayKey())return true;
 if(action==='english-choice'){const q=Number(button.dataset.question),choice=Number(button.dataset.choice);if(e.questions[q]&&Number.isInteger(choice)&&choice>=0&&choice<4){draft.choices[q]=choice;persist();ctx.refresh();}}
 if(action==='english-chunk'){const i=Number(button.dataset.chunk);if(Number.isInteger(i)&&i>=0&&i<e.order.chunks.length&&!draft.order.includes(i)){draft.order.push(i);persist();ctx.refresh();}}
 if(action==='english-clear'){draft.order=[];persist();ctx.refresh();}
 if(action==='english-check'){checked=true;ctx.refresh();}
 if(action==='english-finish'){
  const answer=structuredClone(draft),who=actor;checked=true;const g=C.grade(e,answer);
  if(!g.questions.every(Boolean)||!g.order){ctx.toast('Check the explanations and try the questions again.');ctx.refresh();return true;}
  if(C.wordCount(answer.writing)<15){ctx.toast('Add an English note of at least 15 words.');ctx.refresh();return true;}
  const ok=await ctx.commit(s=>C.finish(s,e,who,answer));if(ok)ctx.toast('English case saved. +40 coins and +50 XP.');
 }
 if(action==='english-reply'){const text=draft.reply,who=actor;if(C.wordCount(text)<5){ctx.toast('Write a reply of at least five English words.');return true;}const ok=await ctx.commit(s=>C.reply(s,e,who,text));if(ok)ctx.toast('Your reply is saved for your partner.');}
 return true;
}
window.AfterHoursEnglish={render,handle,input,openToday,count};
})();
