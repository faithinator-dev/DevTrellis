'use strict';
const supabase = require('../../config/supabase');
const { AppError, NotFoundError, ForbiddenError } = require('../../middleware/errorHandler');
function dependencyError(message){return new AppError(message,'DEPENDENCY_ERROR',502);}
function createAssessmentService(client){
 if(typeof client?.from!=='function') throw new TypeError('A Supabase client is required');
 async function listSections(userId,pathId){
  const {data:path,error:pathError}=await client.from('learning_paths').select('id,title').eq('id',pathId).eq('is_published',true).maybeSingle();
  if(pathError) throw dependencyError('Unable to retrieve this learning path.');
  if(!path) throw new NotFoundError('Learning path not found.');
  const {data:enrolment,error:enrolError}=await client.from('enrolments').select('id').eq('user_id',userId).eq('learning_path_id',pathId).maybeSingle();
  if(enrolError) throw dependencyError('Unable to verify your enrolment.');
  if(!enrolment) throw new ForbiddenError('Enrol in this learning path to access its lessons.');
  const [{data:sections,error},{data:completions,error:completionError}]=await Promise.all([
   client.from('learning_sections').select('id,title,skill_name,objective,lesson_content,order_index').eq('learning_path_id',pathId).eq('is_published',true).order('order_index'),
   client.from('section_completions').select('section_id,best_score,passed_at').eq('user_id',userId)
  ]);
  if(error||completionError) throw dependencyError('Unable to retrieve lesson progress.');
  const completed=new Map((completions||[]).map(x=>[x.section_id,x]));
  return {path,sections:(sections||[]).map(s=>({...s,completed:completed.has(s.id),bestScore:completed.get(s.id)?.best_score??null,passedAt:completed.get(s.id)?.passed_at??null}))};
 }
 async function getQuiz(userId,sectionId){
  const {data:section,error}=await client.from('learning_sections').select('id,learning_path_id,title,skill_name').eq('id',sectionId).eq('is_published',true).maybeSingle();
  if(error) throw dependencyError('Unable to retrieve this lesson.');
  if(!section) throw new NotFoundError('Lesson not found.');
  const {data:enrolment,error:enrolError}=await client.from('enrolments').select('id').eq('user_id',userId).eq('learning_path_id',section.learning_path_id).maybeSingle();
  if(enrolError) throw dependencyError('Unable to verify your enrolment.');
  if(!enrolment) throw new ForbiddenError('Enrol in this learning path to take its quiz.');
  const [{data:questions,error:qError},{data:attempts,error:aError},{data:completion,error:cError}]=await Promise.all([
   client.from('section_quiz_questions').select('id,prompt,options,order_index').eq('section_id',sectionId).order('order_index'),
   client.from('section_quiz_attempts').select('id,attempt_number,score,passed,submitted_at').eq('user_id',userId).eq('section_id',sectionId).order('attempt_number',{ascending:false}).limit(20),
   client.from('section_completions').select('best_score,passed_at').eq('user_id',userId).eq('section_id',sectionId).maybeSingle()
  ]);
  if(qError||aError||cError) throw dependencyError('Unable to load the quiz.');
  return {section,questions:(questions||[]).map(q=>({id:q.id,prompt:q.prompt,options:q.options,orderIndex:q.order_index})),attempts:attempts||[],completion:completion||null,passMark:70};
 }
 async function submitQuiz(userId,sectionId,answers){
  const {data:section,error:sError}=await client.from('learning_sections').select('id,learning_path_id,skill_name').eq('id',sectionId).eq('is_published',true).maybeSingle();
  if(sError) throw dependencyError('Unable to retrieve this lesson.');
  if(!section) throw new NotFoundError('Lesson not found.');
  const {data:enrolment,error:eError}=await client.from('enrolments').select('id').eq('user_id',userId).eq('learning_path_id',section.learning_path_id).maybeSingle();
  if(eError) throw dependencyError('Unable to verify your enrolment.');
  if(!enrolment) throw new ForbiddenError('Enrol in this learning path before submitting its quiz.');
  const {data:questions,error:qError}=await client.from('section_quiz_questions').select('id,correct_option,explanation').eq('section_id',sectionId).order('order_index');
  if(qError) throw dependencyError('Unable to grade this quiz.');
  if(!questions?.length) throw new AppError('This lesson does not have a published quiz yet.','QUIZ_NOT_READY',409);
  const expected=new Set(questions.map(q=>q.id));
  if(Object.keys(answers).length!==questions.length || Object.keys(answers).some(id=>!expected.has(id))) throw new AppError('Answer every question in this quiz before submitting.','INVALID_QUIZ_ANSWERS',400);
  let correct=0;
  const review=questions.map(q=>{const selected=answers[q.id];const isCorrect=selected===q.correct_option;if(isCorrect)correct++;return {questionId:q.id,selectedOption:selected,correctOption:q.correct_option,correct:isCorrect,explanation:q.explanation};});
  const score=Math.round((correct/questions.length)*100);
  const passed=score>=70;
  const {data:attempts,error:aError}=await client.from('section_quiz_attempts').select('attempt_number').eq('user_id',userId).eq('section_id',sectionId).order('attempt_number',{ascending:false}).limit(1);
  if(aError) throw dependencyError('Unable to retrieve quiz attempt history.');
  const attemptNumber=(attempts?.[0]?.attempt_number||0)+1;
  const {data:attempt,error:insertError}=await client.from('section_quiz_attempts').insert({user_id:userId,section_id:sectionId,attempt_number:attemptNumber,score,correct_count:correct,total_questions:questions.length,passed,answers}).select('id,attempt_number,score,correct_count,total_questions,passed,submitted_at').single();
  if(insertError) throw dependencyError('Unable to save this quiz attempt.');
  let skillProgress=null;
  if(passed){
   const {data:priorCompletion,error:completionReadError}=await client.from('section_completions').select('best_score').eq('user_id',userId).eq('section_id',sectionId).maybeSingle();
   if(completionReadError) throw dependencyError('Quiz passed, but section completion could not be retrieved.');
   const {error:completionError}=await client.from('section_completions').upsert({user_id:userId,section_id:sectionId,latest_attempt_id:attempt.id,best_score:Math.max(Number(priorCompletion?.best_score||0),score)},{onConflict:'user_id,section_id'});
   if(completionError) throw dependencyError('Quiz passed, but section completion could not be saved. Please retry.');
   const {data:existing,error:skillReadError}=await client.from('skill_records').select('proficiency_score,sample_count').eq('user_id',userId).eq('skill_name',section.skill_name.toLowerCase()).maybeSingle();
   if(skillReadError) throw dependencyError('Quiz passed, but skill progress could not be retrieved.');
   const previous=existing?Number(existing.proficiency_score):0;
   const count=(existing?.sample_count||0)+1;
   const next=Number((previous===0?score/100:(previous*0.8+(score/100)*0.2)).toFixed(4));
   const {data:skill,error:skillError}=await client.from('skill_records').upsert({user_id:userId,skill_name:section.skill_name.toLowerCase(),proficiency_score:next,sample_count:count},{onConflict:'user_id,skill_name'}).select('skill_name,proficiency_score,sample_count').single();
   if(skillError) throw dependencyError('Quiz passed, but skill progress could not be saved.');
   skillProgress={skillName:skill.skill_name,estimatedProgress:Number(skill.proficiency_score),sampleCount:skill.sample_count};
  }
  return {attempt,passed,passMark:70,review,skillProgress,sectionCompleted:passed};
 }
 return {listSections,getQuiz,submitQuiz};
}
const service=createAssessmentService(supabase);
module.exports={...service,createAssessmentService};
