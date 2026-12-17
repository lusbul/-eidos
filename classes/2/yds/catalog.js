'use strict';
(()=>{
const q=document.querySelector('#find'), empty=document.querySelector('#empty'), all=Array.from(document.querySelectorAll('.module')), cards=[...document.querySelectorAll('.tile')];let before=[];
try{for(const card of cards){if(localStorage.getItem('yds.eidos.2.'+card.dataset.n)){card.classList.add('done');card.querySelector('small').append(' ✓');card.querySelector('small').setAttribute('aria-label','Урок '+card.dataset.n+' виконано');}}}catch{}
function normalize(s){return s.toLowerCase().replace(/[’‘ʼ']/g,'').replace(/\s+/g,' ').trim()}
q.addEventListener('input',()=>{const val=normalize(q.value);if(val&&!before.length)before=all.map(m=>m.open);let count=0;
 all.forEach((m,i)=>{let found=0;m.querySelectorAll('.tile').forEach(c=>{const yes=!val||normalize(c.dataset.search).includes(val);c.hidden=!yes;found+=Number(yes)});m.hidden=!found;if(val&&found)m.open=true;else if(!val&&before.length)m.open=before[i];count+=found;});
 if(!val)before=[];empty.hidden=!!count;});
})();
