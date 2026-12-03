'use strict';
const service=require('./service');
async function listSections(req,res){return res.status(200).json({data:await service.listSections(req.user.id,req.params.pathId)});}
async function getQuiz(req,res){return res.status(200).json({data:await service.getQuiz(req.user.id,req.params.sectionId)});}
async function submitQuiz(req,res){return res.status(201).json({data:await service.submitQuiz(req.user.id,req.params.sectionId,req.validatedBody.answers)});}
module.exports={listSections,getQuiz,submitQuiz};
