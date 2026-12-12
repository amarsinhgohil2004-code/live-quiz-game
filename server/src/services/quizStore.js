const { randomInt } = require('node:crypto');
const mongoose = require('mongoose'); const Quiz = require('../models/Quiz'); const Player = require('../models/Player'); const Answer = require('../models/Answer');
const rooms = new Map(); const code = () => Array.from({ length: 6 }, () => randomInt(36).toString(36)).join('').toUpperCase();
const rank = room => [...room.players.values()].sort((a,b) => b.score-a.score || b.correctAnswers-a.correctAnswers || a.joinedAt-b.joinedAt).map((p,i) => ({ rank:i+1, playerId:p.playerId, name:p.name, score:p.score, correctAnswers:p.correctAnswers, connected:p.connected }));
const safeQuestion = (room, reveal=false) => { const q=room.questions[room.index]; return q ? { text:q.text, options:q.options, index:room.index, total:room.questions.length, endsAt:room.endsAt, ...(reveal ? { correctOption:q.correctOption } : {}) } : null; };
async function persistPlayer(room,p) {
 if (!room.dbId) return null;
 return Player.findOneAndUpdate(
  { quizId:room.dbId, playerId:p.playerId },
  { $set:{name:p.name,score:p.score,correctAnswers:p.correctAnswers,connected:p.connected}, $setOnInsert:{joinedAt:p.joinedAt} },
  { upsert:true, new:true, runValidators:true, setDefaultsOnInsert:true },
 ).lean();
}
function publicRoom(room) { return { title:room.title, quizCode:room.quizCode, status:room.status, currentQuestionIndex:room.index, question:room.status==='active'?safeQuestion(room):null, players:rank(room) }; }
async function createQuiz({title,hostId,questions}) {
 if(typeof title!=='string'||title.trim().length<2||title.length>100) throw Error('Quiz title must be 2–100 characters.');
 if(!Array.isArray(questions)||questions.length<1||questions.length>50) throw Error('Add between 1 and 50 questions.');
 const clean=questions.map((q,i)=>{if(!q||typeof q.text!=='string'||q.text.trim().length<3||!Array.isArray(q.options)||q.options.length!==4||q.options.some(x=>typeof x!=='string'||!x.trim())||!Number.isInteger(q.correctOption)||q.correctOption<0||q.correctOption>3) throw Error(`Question ${i+1} needs text, four options, and a correct answer.`);return{text:q.text.trim(),options:q.options.map(x=>x.trim()),correctOption:q.correctOption};});
 let quizCode;do{quizCode=code();}while(rooms.has(quizCode));const room={quizCode,title:title.trim(),hostId,questions:clean,status:'lobby',index:-1,endsAt:null,startedAt:null,players:new Map(),answers:new Map(),stats:new Map(),hostSocket:null,dbId:null,timer:null};
 if(mongoose.connection.readyState===1){try{const saved=await Quiz.create({title:room.title,quizCode,hostId,questions:clean});room.dbId=saved._id;}catch(e){if(e.code===11000)return createQuiz({title,hostId,questions});console.error('Quiz persistence:',e.message);}}rooms.set(quizCode,room);return room;
}
module.exports={rooms,rank,safeQuestion,publicRoom,createQuiz,persistPlayer,async persistAnswer(room,a){if(!room.dbId)return;try{await Answer.create({quizId:room.dbId,...a});}catch(e){if(e.code===11000)throw Error('Answer already recorded.');console.error('Answer persistence:',e.message);}},async persistQuiz(room,fields){if(room.dbId)Quiz.updateOne({_id:room.dbId},{$set:fields}).catch(e=>console.error('Quiz persistence:',e.message));}};
