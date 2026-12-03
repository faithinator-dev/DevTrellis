'use strict';
(() => {
 const root=document.querySelector('[data-learning-page="path-detail"]');
 if(!root)return;
 const TOKEN_KEY='devtrellis.accessToken';
 const list=root.querySelector('[data-lesson-list]');
 const progress=root.querySelector('[data-lesson-progress]');
 const panel=root.querySelector('[data-quiz-panel]');
 const pathId=decodeURIComponent(location.pathname.split('/').filter(Boolean).pop()||'');
 let sections=[];
 let activeQuiz=null;
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n;};
 async function api(url,options={}){
  const token=localStorage.getItem(TOKEN_KEY);
  if(!token){location.replace('/login');throw new Error('Please sign in to continue.');}
  const response=await fetch(url,{...options,headers:{Accept:'application/json',Authorization:'Bearer '+token,...(options.body?{'Content-Type':'application/json'}:{}),...(options.headers||{})}});
  if(response.status===401){localStorage.removeItem(TOKEN_KEY);localStorage.removeItem('devtrellis.refreshToken');location.replace('/login');throw new Error('Your session expired.');}
  const body=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(body.error?.message||'The request could not be completed.');
  return body.data??body;
 }
 function feedback(message,state='error'){
  const target=root.querySelector('[data-feedback]');
  if(!target)return;
  target.textContent=message;target.dataset.state=state;target.hidden=false;
 }
 async function loadSections(){
  list.replaceChildren(el('p','empty-state','Loading structured lessons…'));
  panel.replaceChildren();
  try{
   const data=await api('/api/v1/learning-paths/'+encodeURIComponent(pathId)+'/sections');
   sections=data.sections||[];
   const completed=sections.filter(s=>s.completed).length;
   progress.textContent=completed+' / '+sections.length+' sections passed';
   list.replaceChildren();
   if(!sections.length){list.append(el('p','empty-state','Lessons are being prepared for this path.'));return;}
   sections.forEach((section,index)=>{
    const card=el('article','lesson-card');
    const heading=el('div','lesson-card__heading');
    const title=el('h3','lesson-card__title',(index+1)+'. '+section.title);
    const state=el('span','badge '+(section.completed?'badge--success':'badge--warning'),section.completed?'Quiz passed':'Quiz required');
    heading.append(title,state);
    const objective=el('p','lesson-card__objective',section.objective);
    const content=el('div','lesson-card__content');
    section.lesson_content.split(/\n\s*\n/).filter(Boolean).forEach(part=>content.append(el('p','',part)));
    const meta=el('p','lesson-card__meta','Skill tracked: '+section.skill_name+(section.bestScore!==null?' · Best score: '+section.bestScore+'%':''));
    const actions=el('div','lesson-card__actions');
    const quiz=el('button','btn btn--primary',section.completed?'Review quiz':'Take section quiz');
    quiz.type='button';quiz.addEventListener('click',()=>loadQuiz(section.id));
    actions.append(quiz);
    card.append(heading,objective,content,meta,actions);
    list.append(card);
   });
  }catch(error){
   list.replaceChildren(el('p','empty-state',error.message));
   if(error.message.toLowerCase().includes('enrol'))list.append(el('p','lesson-card__meta','Use the Enrol in path button above, then these lessons will unlock.'));
   const retry=el('button','btn btn--secondary','Retry lessons');retry.type='button';retry.addEventListener('click',loadSections);list.append(retry);
   progress.textContent='Enrolment required';
  }
 }
 async function loadQuiz(sectionId){
  panel.replaceChildren(el('p','empty-state','Loading quiz…'));
  try{
   const quiz=await api('/api/v1/learning-sections/'+encodeURIComponent(sectionId)+'/quiz');
   activeQuiz=quiz;
   renderQuiz(quiz);
  }catch(error){panel.replaceChildren(el('p','empty-state',error.message));}
 }
 function renderQuiz(quiz){
  panel.replaceChildren();
  const card=el('section','quiz-card');
  const heading=el('div','lesson-card__heading');
  heading.append(el('h3','lesson-card__title',quiz.section.title+' — Knowledge check'),el('span','badge badge--brand',quiz.passMark+'% to pass'));
  card.append(heading,el('p','lesson-card__meta',quiz.questions.length+' questions · Your answers are graded on the server.'));
  const form=el('form','quiz-form');
  quiz.questions.forEach((q,index)=>{
   const field=el('fieldset','quiz-question');
   const legend=el('legend','quiz-question__prompt',(index+1)+'. '+q.prompt);
   field.append(legend);
   q.options.forEach((option,optionIndex)=>{
    const label=el('label','quiz-option');
    const radio=document.createElement('input');radio.type='radio';radio.name=q.id;radio.value=String(optionIndex);radio.required=true;
    label.append(radio,el('span','',option));field.append(label);
   });
   form.append(field);
  });
  const submit=el('button','btn btn--primary','Submit answers');submit.type='submit';
  form.append(submit);
  form.addEventListener('submit',async event=>{
   event.preventDefault();submit.disabled=true;submit.textContent='Grading…';
   const answers={};
   quiz.questions.forEach(q=>{const selected=form.querySelector('input[name="'+CSS.escape(q.id)+'"]:checked');if(selected)answers[q.id]=Number(selected.value);});
   try{
    const result=await api('/api/v1/learning-sections/'+encodeURIComponent(quiz.section.id)+'/quiz-attempts',{method:'POST',body:JSON.stringify({answers})});
    renderResult(quiz,result);
    await loadSections();
   }catch(error){feedback(error.message);submit.disabled=false;submit.textContent='Try submission again';}
  });
  card.append(form);
  if(quiz.attempts?.length){
   const history=el('details','quiz-history');
   const summary=el('summary','', 'Previous attempts ('+quiz.attempts.length+')');
   history.append(summary);
   quiz.attempts.forEach(a=>history.append(el('p','quiz-history__item','#'+a.attempt_number+' · '+a.score+'% · '+(a.passed?'Passed':'Not passed')+' · '+new Date(a.submitted_at).toLocaleString())));
   card.append(history);
  }
  panel.append(card);
  card.scrollIntoView({behavior:'smooth',block:'start'});
 }
 function renderResult(quiz,result){
  panel.replaceChildren();
  const card=el('section','quiz-result '+(result.passed?'quiz-result--passed':'quiz-result--retry'));
  card.append(el('h3','lesson-card__title',result.passed?'Section passed':'Not quite — try again'));
  card.append(el('p','quiz-result__score',result.attempt.score+'%'));
  card.append(el('p','',result.attempt.correct_count+' of '+result.attempt.total_questions+' correct. '+(result.passed?'This section is now complete.':'You need '+result.passMark+'% to unlock section completion.')));
  result.review.forEach((item,index)=>{
   const question=quiz.questions.find(q=>q.id===item.questionId);
   const row=el('article','quiz-review');
   row.append(el('strong','',((index+1)+'. ')+(item.correct?'Correct':'Review this answer')));
   row.append(el('p','',question?.prompt||''));
   row.append(el('p','quiz-review__answer','Correct answer: '+(question?.options[item.correctOption]||'See explanation')));
   row.append(el('p','quiz-review__explanation',item.explanation));
   card.append(row);
  });
  if(result.skillProgress)card.append(el('p','lesson-card__meta','Skill progress updated: '+result.skillProgress.skillName+' · '+Math.round(result.skillProgress.estimatedProgress*100)+'% estimated'));
  const retry=el('button','btn btn--primary',result.passed?'Continue learning':'Retry quiz');retry.type='button';
  retry.addEventListener('click',()=>result.passed?loadSections():loadQuiz(quiz.section.id));
  card.append(retry);
  panel.append(card);
  card.scrollIntoView({behavior:'smooth',block:'start'});
 }
 window.addEventListener('devtrellis:enrolment-changed',loadSections);
 void loadSections();
})();
