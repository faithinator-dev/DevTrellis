'use strict';
(() => {
  const root=document.querySelector('[data-workspace-page]');
  if(!root)return;
  const page=root.dataset.workspacePage;
  const TOKEN='devtrellis.accessToken', REFRESH='devtrellis.refreshToken';
  const feedback=root.querySelector('[data-feedback]');
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text??'');return n;};
  const say=(message,state='error')=>{if(feedback){feedback.textContent=message;feedback.dataset.state=state;feedback.hidden=false;}};
  async function api(url,options={}){
    const token=localStorage.getItem(TOKEN);
    if(!token){location.replace('/login');throw new Error('Please sign in to continue.');}
    const response=await fetch(url,{...options,headers:{Accept:'application/json',Authorization:'Bearer '+token,...(options.body?{'Content-Type':'application/json'}:{}),...(options.headers||{})}});
    if(response.status===401){localStorage.removeItem(TOKEN);localStorage.removeItem(REFRESH);location.replace('/login');throw new Error('Your session expired. Please sign in again.');}
    const payload=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(payload.error?.message||'The request could not be completed.');
    return payload;
  }
  function disclaimer(data){const box=el('aside','diagnostic-disclaimer');box.setAttribute('role','note');box.append(el('strong','', 'Diagnostic limitation'),el('p','',data?.diagnosticLimitation||'This analysis checks known patterns and cannot prove code is correct, secure, or complete.'));return box;}
  function badge(status){const c=status==='clean'||status==='completed'?'badge--success':status==='issues_found'||status==='needs_improvement'?'badge--warning':'badge--info';return el('span','badge '+c,String(status||'unknown').replace(/_/g,' '));}
  function listSection(title,items,empty){const section=el('section','result-section');section.append(el('h3','result-section__title',title));if(!Array.isArray(items)||!items.length){section.append(el('p','empty-state',empty||'No findings in this category.'));return section;}const ul=el('ul','result-findings');items.forEach(item=>{const value=typeof item==='string'?item:(item.message||item.description||JSON.stringify(item));ul.append(el('li','',value));});section.append(ul);return section;}
  function renderDiagnostic(target,data){
    target.replaceChildren();const card=el('article','card result-card');const head=el('div','result-card__heading');head.append(el('h2','card__title','Analysis result'),badge(data.diagnosticStatus||data.diagnostic_status));card.append(head);
    card.append(el('p','result-card__explanation',data.explanation||'No explanation was returned.'));
    if(data.errorCategory)card.append(el('p','field-hint','Category: '+String(data.errorCategory).replace(/_/g,' ')+' · Severity: '+(data.severity||'info')+' · Confidence: '+(data.confidence||'rule')));
    if(data.suggestedFix)card.append(el('h3','result-section__title','Suggested fix'),el('p','result-copy',data.suggestedFix));
    if(data.correctiveExample)card.append(el('h3','result-section__title','Corrective example'),el('pre','code-sample',data.correctiveExample));
    if(data.matchedRules?.length)card.append(listSection('Matched patterns',data.matchedRules));
    card.append(disclaimer(data));target.append(card);
  }
  function renderReview(target,data){
    target.replaceChildren();const card=el('article','card result-card');const head=el('div','result-card__heading');head.append(el('h2','card__title','Review findings'),badge(data.confidence||'rule'));card.append(head);
    card.append(listSection('Readability notes',data.readabilityNotes),listSection('Detected patterns',data.detectedPatterns),listSection('Maintainability',data.maintainabilityNotes),listSection('Security warnings',data.securityWarnings),listSection('Improvement suggestions',data.improvementSuggestions));
    target.append(card);
  }
  function renderRows(container,rows,kind){
    container.replaceChildren();if(!rows.length){container.append(el('p','empty-state','Nothing here yet. Complete a challenge or submit a diagnostic to build your history.'));return;}
    rows.forEach(row=>{const card=el('article','card tool-list__item');const top=el('div','result-card__heading');const title=kind==='history'?(row.language+' · '+(row.errorCategory||'General')):(row.challengeTitle||'Challenge');top.append(el('strong','',title),badge(kind==='history'?row.diagnosticStatus:row.completionStatus));card.append(top);
      const summary=kind==='history'?(row.explanation||'No explanation saved.'):(row.technology||'')+' · '+(row.difficulty||'')+' · '+(row.diagnosticStatus||'No diagnostic');card.append(el('p','result-copy',summary));
      const date=row.createdAt||row.updatedAt||row.completedAt;if(date)card.append(el('span','field-hint',new Date(date).toLocaleString()));
      if(kind==='progress'&&row.bestSubmissionId){const link=el('a','btn btn--secondary btn--sm','View latest submission');link.href='/submission-result?submissionId='+encodeURIComponent(row.bestSubmissionId);card.append(link);}
      container.append(card);
    });
  }
  function pagination(meta,page,load){const p=root.querySelector('[data-pagination]');if(!p)return;const total=Math.max(1,Math.ceil((meta.total||0)/(meta.limit||20)));p.hidden=total<=1;p.querySelector('[data-page-label]').textContent='Page '+(meta.page||page)+' of '+total;const prev=p.querySelector('[data-page-prev]'),next=p.querySelector('[data-page-next]');prev.disabled=page<=1;next.disabled=page>=total;prev.onclick=()=>load(page-1);next.onclick=()=>load(page+1);}
  async function loadHistory(pageNum=1){const box=root.querySelector('[data-history-list]');box.setAttribute('aria-busy','true');try{const q=new URLSearchParams({page:String(pageNum),limit:'10'});const lang=root.querySelector('[data-filter-language]').value,status=root.querySelector('[data-filter-status]').value;if(lang)q.set('language',lang);if(status)q.set('diagnosticStatus',status);const payload=await api('/api/v1/diagnostics/history?'+q);renderRows(box,payload.data||[],'history');pagination(payload.meta||{},pageNum,loadHistory);}catch(e){box.replaceChildren(el('p','empty-state',e.message));say(e.message);}finally{box.setAttribute('aria-busy','false');}}
  async function loadProgress(pageNum=1){const box=root.querySelector('[data-progress-list]');box.setAttribute('aria-busy','true');try{const q=new URLSearchParams({page:String(pageNum),limit:'10'}),status=root.querySelector('[data-filter-status]').value;if(status)q.set('completionStatus',status);const payload=await api('/api/v1/progress?'+q);renderRows(box,payload.data||[],'progress');pagination(payload.meta||{},pageNum,loadProgress);}catch(e){box.replaceChildren(el('p','empty-state',e.message));say(e.message);}finally{box.setAttribute('aria-busy','false');}}
  async function submitDebug(event){event.preventDefault();const form=event.currentTarget,button=form.querySelector('[data-submit]'),output=root.querySelector('[data-debug-result]');const body=Object.fromEntries(new FormData(form).entries());if(body.language==='other'){body.language=String(body.otherLanguage||'').trim();if(!body.language){say('Enter the programming language you want to use.');form.elements.otherLanguage.focus();return;}}delete body.otherLanguage;if(!body.code.trim()&&!body.errorMessage.trim()&&!body.stackTrace.trim()){say('Add code, an error message, or a stack trace first.');return;}button.disabled=true;button.textContent='Analysing…';output.replaceChildren(el('p','empty-state','Checking known diagnostic patterns…'));try{const payload=await api('/api/v1/diagnostics/analyze',{method:'POST',body:JSON.stringify(body)});renderDiagnostic(output,payload.data||{});say('Analysis saved to your diagnostic history.','success');}catch(e){output.replaceChildren();say(e.message);}finally{button.disabled=false;button.textContent='Analyse code';}}
  async function submitReview(event){event.preventDefault();const form=event.currentTarget,button=form.querySelector('[data-submit]'),output=root.querySelector('[data-review-result]'),body=Object.fromEntries(new FormData(form).entries());if(!body.sourceCode.trim()){say('Paste some code before requesting a review.');return;}button.disabled=true;button.textContent='Reviewing…';output.replaceChildren(el('p','empty-state','Reviewing code patterns…'));try{const payload=await api('/api/v1/reviews',{method:'POST',body:JSON.stringify(body)});renderReview(output,payload.data||{});say('Code review saved.','success');}catch(e){output.replaceChildren();say(e.message);}finally{button.disabled=false;button.textContent='Review code';}}
  async function loadAnalytics(){try{const payload=await api('/api/v1/analytics/overview'),data=payload.data||{};root.querySelector('[data-analytics="completed"]').textContent=data.totalCompletedChallenges??0;root.querySelector('[data-analytics="submissions"]').textContent=data.totalSubmissions??0;root.querySelector('[data-analytics="streak"]').textContent=(data.streak??0)+' days';
    const skills=root.querySelector('[data-analytics-skills]');skills.replaceChildren();(data.skillProgress||[]).forEach(skill=>{const item=el('div','skill-item'),head=el('div','skill-item__heading'),name=el('strong','',skill.skillName||'General'),pct=Math.round(Math.max(0,Math.min(1,Number(skill.estimatedProgress)||0))*100);head.append(name,el('span','',pct+'% estimated'));const track=el('div','skill-track');track.setAttribute('role','progressbar');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-valuenow',pct);track.setAttribute('aria-label',(skill.skillName||'Skill')+' estimated progress');const fill=el('span','skill-track__fill');fill.style.width=pct+'%';track.append(fill);item.append(head,track,el('span','skill-item__note',skill.label||'Estimated progress — not a measurement of ability.'));skills.append(item);});if(!skills.children.length)skills.append(el('p','empty-state','Skill estimates appear after learning activity.'));
    const cats=root.querySelector('[data-analytics-categories]');cats.replaceChildren();(data.topErrorCategories||[]).forEach(c=>{const row=el('div','category-row');row.append(el('strong','category-row__name',String(c.category||'unknown').replace(/_/g,' ')));const meta=el('div','category-row__meta');meta.append(el('span','badge badge--info',c.count+' occurrences'),el('span','badge',c.relatedSkill||'General'));row.append(meta);cats.append(row);});if(!cats.children.length)cats.append(el('p','empty-state','No repeated diagnostic patterns yet.'));
    root.querySelector('[data-analytics-recommendation]').textContent=data.recommendation||'Complete a challenge or run a diagnostic to build your history.';
  }catch(e){say(e.message);}}
  if(page==='debug'){const form=root.querySelector('[data-debug-form]'),language=form.elements.language,otherField=root.querySelector('#other-language-field'),otherInput=form.elements.otherLanguage;const syncOtherLanguage=()=>{const show=language.value==='other';otherField.hidden=!show;otherInput.required=show;if(!show)otherInput.value='';};language.addEventListener('change',syncOtherLanguage);syncOtherLanguage();form.addEventListener('submit',submitDebug);}
  if(page==='review'){root.querySelector('[data-review-form]').addEventListener('submit',submitReview);}
  if(page==='history'){root.querySelectorAll('[data-filter-language],[data-filter-status]').forEach(x=>x.addEventListener('change',()=>loadHistory(1)));void loadHistory();}
  if(page==='progress'){root.querySelector('[data-filter-status]').addEventListener('change',()=>loadProgress(1));void loadProgress();}
  if(page==='analytics')void loadAnalytics();
})();