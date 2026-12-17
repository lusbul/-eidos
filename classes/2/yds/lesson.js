'use strict';
(()=>{
const $=id=>document.getElementById(id), d=JSON.parse($('lesson-data').textContent), diagnostic=d.diagnostic;
const ns='yds.eidos.2.', panel=$('play'), speakSection=$('audio-msg');
let index=0, points=0, review=[], selected=null, dragged=false, drag=null, state=[], deck=[], targetBtns=[], trayBtns=[], done=false, cur=null, status=null, next=null, tray=null, check=null, audio=null, voiceCache=null;
const canVoice=()=>('speechSynthesis' in window)&&('SpeechSynthesisUtterance' in window);
const uk=()=>canVoice()?speechSynthesis.getVoices().find(v=>/^uk([-_]|$)/i.test(v.lang)):null;
function stopSpeech(){if(audio){audio.pause();audio=null}if(canVoice())speechSynthesis.cancel()}
async function say(text,key,clip){stopSpeech();speakSection.textContent='';
 const sound=clip||(key&&d.audio?.[index]);
 if(sound){audio=new Audio('data:audio/mpeg;base64,'+sound);try{await audio.play();return}catch{}}
 if(canVoice()){voiceCache=uk();if(voiceCache){const s=new SpeechSynthesisUtterance(text);s.lang='uk-UA';s.voice=voiceCache;s.rate=.86;speechSynthesis.speak(s);return}}
 speakSection.textContent='Українське озвучення недоступне на цьому пристрої.';
}
function node(tag,cls,text){const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x}
function button(text,cls,on){const b=node('button',cls,text);b.type='button';b.addEventListener('click',on);return b}
function pict(icon){const assets={'🔱':'tryzub','🇺🇦':'prapor','☀️':'sun','🌎':'earth','🌍':'earth','🌏':'earth','💧':'drop','🍂':'leaf','🌱':'sprout','❄️':'snow','🌷':'flower','☁️':'cloud','🌧️':'rain'};const file=assets[icon];if(file){const i=node('img');i.src='pic/'+file+'.svg';i.alt='';i.setAttribute('aria-hidden','true');return i}const p=node('span','pic'+(Array.from(icon.replaceAll('\ufe0f','')).length>3?' compound':''),icon);p.setAttribute('aria-hidden','true');return p}
function shuffle(n){const a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}if(n>1&&a.every((v,i)=>v===i))a.push(a.shift());return a}
function mark(message,mode){status.textContent=message;status.dataset.state=mode||''}
function learnMark(pointsEarned){points+=Number(pointsEarned);review.push({q:cur.q,ok:!!pointsEarned});done=true;next.hidden=false;next.focus({preventScroll:true});stopSpeech()}
function targetText(b,card){b.replaceChildren(pict(card[0]),node('span',null,card[1]));}
function scene(parent){const imgs={11:'earth',12:'orbit',13:'seasons',64:'cycle',77:'land'};if(index||!imgs[d.n])return;const i=node('img','scheme');i.src='pic/'+imgs[d.n]+'.svg';i.alt={11:'Земля з космосу',12:'Сонце освітлює один бік Землі',13:'Дерево в чотири пори року',64:'Шлях води від водойми до хмари й назад',77:'Рівнина, пагорб і гора'}[d.n];parent.append(i)}
function render(shouldFocus){
 stopSpeech();speakSection.textContent='';panel.replaceChildren();done=false;selected=null;dragged=false;drag=null;targetBtns=[];trayBtns=[];cur=d.tasks[index];
 $('count').textContent=(index+1)+' / '+(d.tasks.length+1);$('bar').value=index+1;
 const heading=node('div','taskhead'), h=node('h2',null,cur.q);h.id='question';h.tabIndex=-1;heading.append(h);const s=button('🔊','soft speak',()=>say(cur.q,d.nn+'-'+(index+1)));s.setAttribute('aria-label','Послухати завдання');heading.append(s);panel.append(heading);
 if(!diagnostic)scene(panel);
 if(cur.type!=='pick'){panel.append(node('p','action',cur.type==='sort'?'Перетягни або натисни двічі: картка, тоді місце.':'Натискай по черзі або перетягуй.'))}
 tray=node('div','choices');panel.append(tray);
 const games=cur.type==='pick'?cur.options:cur.items;
 deck=shuffle(games.length);state=games.map(()=>null);
 deck.forEach(i=>{const card=games[i], b=button('','picture'+(cur.type!=='pick'?' draggable':''),()=>{if(dragged){dragged=false;return}handleCard(i,b)});targetText(b,card);b.dataset.card=i;trayBtns[i]=b;tray.append(b);if(cur.type!=='pick'){b.setAttribute('aria-pressed','false');dragIt(b,i,card[0]);}});
 if(cur.type!=='pick'){
  const targets=node('div',cur.type==='sort'?'bins':'slots');targets.setAttribute('aria-label',cur.type==='sort'?'Куди класти картки':'Порядок карток');
  const g=cur.type==='sort'?cur.groups:games.map((_,i)=>['',String(i+1)]);
  g.forEach((group,j)=>{const b=button('',cur.type==='sort'?'bin':'slot',()=>place(j,selected));b.dataset.target=j;targetBtns.push(b);targets.append(b);});panel.append(targets);paint();
 }
 status=node('div','feedback');status.setAttribute('role','status');status.setAttribute('aria-live','polite');panel.append(status);
 const tools=node('div','tools');panel.append(tools);
 check=null;const hint=node('p','hint');hint.hidden=true;
 if(!diagnostic&&cur.hint){const hb=button('💡 Підказка','soft',()=>{hint.hidden=!hint.hidden;hb.setAttribute('aria-expanded',String(!hint.hidden));});hb.setAttribute('aria-expanded','false');tools.append(hb);hint.textContent=cur.hint}
 if(cur.type!=='pick'){
  tools.append(button('↻ Спочатку','soft',resetCards));
  if(cur.type==='order'||diagnostic){check=button(diagnostic?'Готово':'Перевірити','primary',evaluate);tools.append(check)}
 }
 next=button(index+1<d.tasks.length?'Далі →':'Обери й скажи →','primary',advance);next.hidden=true;tools.append(next);panel.append(hint);
 if(check)check.disabled=true;
 if(shouldFocus)h.focus({preventScroll:true});
}
function handleCard(i,b){
 if(done)return;const t=cur.type;
 if(t==='pick'){
   if(diagnostic){trayBtns.forEach(x=>x.disabled=true);b.classList.add('selected');mark('Відповідь збережено.');learnMark(i===cur.answer);return}
   if(i!==cur.answer){b.classList.add('wrong');mark('↻ Спробуй іще.','retry');return}
   b.classList.add('right');trayBtns.forEach(x=>x.disabled=true);mark('✓ Так!','good');learnMark(true);return;
 }
 if(state[i]!==null){state[i]=null;selected=null;mark('');paint();return}
 if(t==='order'){const j=state.findIndex((_,j)=>!state.includes(j));if(j>=0){place(j,i);return}}
 selected=selected===i?null:i;paint();
}
function resetCards(){
 if(done)return;state.fill(null);selected=null;mark('');paint();
}
function paint(){
 trayBtns.forEach((b,i)=>{b.classList.toggle('selected',i===selected);b.classList.toggle('locked',state[i]!==null);b.setAttribute('aria-pressed',String(i===selected));b.disabled=done});
 targetBtns.forEach((b,j)=>{
  b.replaceChildren();b.disabled=done;
  if(cur.type==='sort'){
    const g=cur.groups[j];b.append(pict(g[0]),node('span',null,g[1]));
    const entries=state.map((v,i)=>v===j?cur.items[i]:null).filter(Boolean);
    if(entries.length)b.append(node('span','tokens',entries.map(a=>a[0]).join(' ')));
    b.setAttribute('aria-label',g[1]+(entries.length?': '+entries.map(a=>a[1]).join(', '):''));
  }else{
    const i=state.indexOf(j);if(i<0){b.textContent=String(j+1);b.setAttribute('aria-label','Місце '+(j+1));}
    else{targetText(b,cur.items[i]);b.setAttribute('aria-label','Місце '+(j+1)+': '+cur.items[i][1]);}
  }
 });
 if(check)check.disabled=done||state.includes(null);
}
function place(j,i){
 if(done||!Number.isInteger(i))return;
 if(cur.type==='sort'&&!diagnostic&&cur.items[i][2]!==j){selected=i;paint();mark('↻ Спробуй інше місце.','retry');return}
 if(cur.type==='order'){const old=state.indexOf(j);if(old>=0&&old!==i){state[old]=state[i]??null}}
 state[i]=j;selected=null;mark('');paint();
 if(cur.type==='sort'&&!diagnostic&&!state.includes(null)){mark('✓ Усі картки на місці!','good');learnMark(true);paint()}
}
function evaluate(){
 if(done||state.includes(null))return;
 const ok=state.every((v,i)=>v===(cur.type==='order'?i:cur.items[i][2]));
 if(!diagnostic&&!ok){mark('↻ Поміняй картки місцями.','retry');return}
 mark(diagnostic?'Відповідь збережено.':'✓ Так!','good');learnMark(ok);paint();
}
function dragIt(b,i,symbol){
 b.addEventListener('pointerdown',e=>{if(done||e.button!==0||!e.isPrimary)return;dragged=false;drag={x:e.clientX,y:e.clientY,id:e.pointerId,i,symbol,ghost:null};});
 b.addEventListener('dragstart',e=>e.preventDefault());
}
function over(e){return document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-target]')}
window.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;if(!drag.ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;
 if(!drag.ghost){drag.ghost=node('div','ghost',drag.symbol);drag.ghost.setAttribute('aria-hidden','true');document.body.append(drag.ghost)}
 drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';targetBtns.forEach(b=>b.classList.toggle('active',b===over(e)));
});
function finishDrag(e){if(!drag||drag.id!==e.pointerId)return;
 if(drag.ghost){dragged=true;drag.ghost.remove();targetBtns.forEach(b=>b.classList.remove('active'));const t=e.type==='pointerup'&&over(e);if(t)place(Number(t.dataset.target),drag.i);setTimeout(()=>{dragged=false},250)}
 drag=null;
}
window.addEventListener('pointerup',finishDrag);window.addEventListener('pointercancel',finishDrag);
function advance(){if(!done)return;index++;if(index<d.tasks.length)render(true);else showTalk()}
const moduleNumber=String(Math.ceil(d.n/5)).padStart(2,'0');
const getLocalJson=url=>fetch(new URL(url,location.href)).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(()=>null);
let extras=null;
let extraRequest=getLocalJson('talk/'+moduleNumber+'.json');
const reflectionRequest=getLocalJson('talk/reflect.json');
const reflectionTypes=[
 {q:'Як тобі урок?',opts:[['🤩','Дуже цікавий'],['🙂','Цікавий'],['😐','Не дуже цікавий']]},
 {q:'Як було виконувати завдання?',opts:[['✅','Легко'],['💪','Треба було подумати'],['🙋','Потрібна допомога']]},
 {q:'Що хочеш далі?',opts:[['🔁','Спробувати ще'],['🔎','Дізнатися більше'],['➡️','Інша тема']]}
];
function sayButton(label,fn){const b=button('🔊','soft speak',fn);b.setAttribute('aria-label',label);return b}
function previewHeading(label,icon,fn){
 const line=node('div','taskhead'),h=node('h2',null,label);h.tabIndex=-1;
 line.append(h);if(fn)line.append(sayButton(icon,fn));panel.append(line);return h;
}
function openEndStage(){
 stopSpeech();speakSection.textContent='';panel.replaceChildren();panel.classList.remove('finish');
}
async function showTalk(){
 openEndStage();
 $('bar').value=d.tasks.length+1;$('count').textContent=(d.tasks.length+1)+' / '+(d.tasks.length+1);
 const wait=node('p','muted','Готуємо картки…');wait.setAttribute('role','status');panel.append(wait);
 const page=await extraRequest;
 extras=page?.[d.n]||null;
 if(!extras) {
   extraRequest=getLocalJson('talk/'+moduleNumber+'.json');
   const retry=await extraRequest;
   extras=retry?.[d.n]||null;
 }
 panel.replaceChildren();
 const prompt=extras?.prompt||'Де це знадобиться?';
 const picks=extras?.cards||[['🏫','У школі','У школі це знадобиться, коли…'],['🏠','Удома','Удома це знадобиться, коли…'],['🌳','На прогулянці','На прогулянці це знадобиться, коли…']];
 const title=previewHeading('💬 Обери й скажи','Послухати усне завдання',()=>say(prompt+' '+picks.map(x=>x[1]).join('. '),null,extras?.a?.[0]));
 panel.append(node('p','oral-question',prompt),node('p','action','Натисни на картинку.'));
 const choice=node('div','choices');choice.setAttribute('aria-label','Обери картинку');panel.append(choice);
 const promptBox=node('div','saybox');promptBox.hidden=true;
 const sp=node('p','sayline');sp.setAttribute('role','status');
 let current=0;
 promptBox.append(node('span','say-label','Скажи вголос'),sp,sayButton('Послухати початок фрази',()=>say(picks[current][2],null,extras?.a?.[current+1])));panel.append(promptBox);
 const controls=node('div','tools'), result=button('🌟 Мій результат','primary',finish);
 result.id='my-result';result.hidden=true;controls.append(result);panel.append(controls);
 const cards=picks.map((item,i)=>{
   const card=button('','picture',()=>{
     current=i;
     cards.forEach((btn,j)=>{btn.classList.toggle('selected',i===j);btn.setAttribute('aria-pressed',String(j===i));});
     sp.textContent=picks[i][2];promptBox.hidden=false;result.hidden=false;
   });
   card.setAttribute('aria-pressed','false');targetText(card,item);choice.append(card);return card;
 });
 title.focus({preventScroll:true});
}
function finish(){
 openEndStage();try{localStorage.setItem(ns+d.n,'1')}catch{}panel.classList.add('finish');$('progress').hidden=true;
 const emoji=node('div','celebrate','🌟');emoji.setAttribute('aria-hidden','true');panel.append(emoji);
 const title=previewHeading('Гарна робота!','Послухати мій результат',()=>say(extras?.summary||'Урок завершено!',null,extras?.a?.[4]));
 if(extras?.achievements?.length){
   const intro=node('p','achievement-intro',diagnostic?(points===d.tasks.length?'Тобі вдалося:':'Завдання уроку:'):'Тобі вдалося:');
   const ul=node('ul','achievements');
   extras.achievements.forEach(v=>ul.append(node('li',null,v)));panel.append(intro,ul);
 }else panel.append(node('p',null,'Усі завдання виконано.'));
 if(diagnostic){
   panel.append(node('p','score','Правильно: '+points+' з '+d.tasks.length));
   const detail=node('details','teacher');detail.append(node('summary',null,'Що повторити?'));
   const missed=review.filter(x=>!x.ok);
   for(const a of missed)detail.append(node('p',null,a.q));
   if(!missed.length)detail.append(node('p',null,'Цього разу все вдалося.'));
   panel.append(detail);
 }
 renderReflection();
 const buttons=node('div','tools'), cat=node('a','link','🗂 Усі уроки');cat.href='../ya-doslidzhuiu-svit.html';buttons.append(cat);
 if(d.n<105){const link=node('a','primary','Наступний урок →');link.href=String(d.n+1).padStart(3,'0')+'.html';buttons.append(link)}
 buttons.append(button('↻ Ще раз','soft',()=>{panel.classList.remove('finish');$('progress').hidden=false;index=0;points=0;review=[];render(true)}));panel.append(buttons);title.focus({preventScroll:true});
}
function renderReflection(){
 const refIdx=(d.n-1)%reflectionTypes.length, spec=reflectionTypes[refIdx];
 const wrap=node('section','reflection'), row=node('div','taskhead'), h=node('h3',null,spec.q);
 const speech=spec.q+' '+spec.opts.map(x=>x[1]).join('. '), speaker=sayButton('Послухати запитання про урок',()=>{
   if(refSound)say(speech,null,refSound);
   else say(speech,null);
 });
 let refSound=null;
 reflectionRequest.then(r=>{refSound=r?.[refIdx]||null;});
 wrap.setAttribute('aria-label','Коротка рефлексія');
 row.append(h,speaker);wrap.append(row);
 const area=node('div','choices');wrap.append(area);
 const msg=node('p','reflection-msg');msg.hidden=true;msg.setAttribute('role','status');wrap.append(msg);
 let saved=null;
 try{const n=localStorage.getItem(ns+'reflection.'+d.n);if(n!==null&&/^[012]$/.test(n))saved=Number(n);}catch{}
 const bs=spec.opts.map((opt,i)=>{
   const b=button('','picture',()=>{
     stopSpeech();
     bs.forEach((o,j)=>{o.classList.toggle('selected',i===j);o.setAttribute('aria-pressed',String(i===j));});
     try{localStorage.setItem(ns+'reflection.'+d.n,String(i));}catch{}
     msg.textContent='Дякую за відповідь!';msg.hidden=false;
   });
   if(saved===i)b.classList.add('selected');
   b.setAttribute('aria-pressed',String(saved===i));targetText(b,opt);area.append(b);return b;
 });
 panel.append(wrap);
}
$('bar').max=d.tasks.length+1;
render(false);
})();
