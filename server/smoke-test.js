const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { io } = require('socket.io-client');
const base = process.env.TEST_SERVER_URL || 'http://localhost:5000';
const waitFor = (socket, event, predicate=()=>true, timeout=5000) => new Promise((resolve,reject)=>{const timer=setTimeout(()=>{socket.off(event,handler);reject(Error(`Timed out waiting for ${event}`))},timeout);const handler=data=>{if(!predicate(data))return;clearTimeout(timer);socket.off(event,handler);resolve(data)};socket.on(event,handler)});
const connect = (origin) => new Promise((resolve,reject)=>{const socket=io(base,{reconnection:false,timeout:5000,extraHeaders:origin?{Origin:origin}:{}});socket.once('connect',()=>resolve(socket));socket.once('connect_error',reject)});
async function main(){
 const origins=['http://localhost:5173','http://127.0.0.1:5173','http://172.17.96.1:5173'];
 for(const origin of origins){
  const preflight=await fetch(`${base}/api/quizzes`,{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'}});
  assert.equal(preflight.status,204,`OPTIONS preflight from ${origin}`);assert.equal(preflight.headers.get('access-control-allow-origin'),origin);
  assert.match(preflight.headers.get('access-control-allow-methods')||'',/POST/);
 }
 const hostId=randomUUID(), playerId=randomUUID(), secondId=randomUUID(), thirdId=randomUUID();
 const response=await fetch(`${base}/api/quizzes`,{method:'POST',headers:{Origin:origins[0],'Content-Type':'application/json'},body:JSON.stringify({title:'Smoke Test Quiz',hostId,questions:[{text:'Select the correct answer',options:['Correct','Wrong','Wrong too','No'],correctOption:0},{text:'Second synchronized question',options:['One','Two','Three','Four'],correctOption:1}]})});
 assert.equal(response.status,201);const created=await response.json();assert.match(created.quizCode,/^[A-Z0-9]{6}$/);
 assert.equal(response.headers.get('access-control-allow-origin'),origins[0]);
 for(const origin of origins){const get=await fetch(`${base}/api/quizzes/${created.quizCode}`,{headers:{Origin:origin}});assert.equal(get.status,200);assert.equal(get.headers.get('access-control-allow-origin'),origin);}
 const host=await connect(origins[0]),player=await connect(origins[1]),second=await connect(origins[2]),third=await connect(origins[1]);let resumed;
 try{
  host.emit('host:register',{quizCode:created.quizCode,hostId});await waitFor(host,'quiz:room');
  const rosterOne=waitFor(host,'quiz:playerJoined',data=>data.quizCode===created.quizCode&&data.players.length===1);const joinedPromise=waitFor(player,'quiz:joined');player.emit('player:joinQuiz',{quizCode:created.quizCode,playerId,name:'Smoke Player'});await joinedPromise;assert.equal((await rosterOne).players[0].name,'Smoke Player');
  const rosterTwo=waitFor(host,'quiz:playerJoined',data=>data.quizCode===created.quizCode&&data.players.length===2);const secondJoined=waitFor(second,'quiz:joined');second.emit('player:joinQuiz',{quizCode:created.quizCode,playerId:secondId,name:'Wrong Answer'});await secondJoined;assert.equal((await rosterTwo).players.length,2);
  const rosterThree=waitFor(host,'quiz:playerJoined',data=>data.quizCode===created.quizCode&&data.players.length===3);const thirdJoined=waitFor(third,'quiz:joined');third.emit('player:joinQuiz',{quizCode:created.quizCode,playerId:thirdId,name:'Third Player'});await thirdJoined;assert.deepEqual((await rosterThree).players.map(p=>p.name).sort(),['Smoke Player','Third Player','Wrong Answer']);
  const questionPromise=waitFor(player,'quiz:question');const secondQuestion=waitFor(second,'quiz:question');const thirdQuestion=waitFor(third,'quiz:question');host.emit('host:startQuiz',{quizCode:created.quizCode,hostId});const questionEvent=await questionPromise;const [secondQuestionEvent,thirdQuestionEvent]=await Promise.all([secondQuestion,thirdQuestion]);assert.equal(secondQuestionEvent.endsAt,questionEvent.endsAt);assert.equal(thirdQuestionEvent.endsAt,questionEvent.endsAt);
  assert.equal(Object.hasOwn(questionEvent.question,'correctOption'),false,'answer key must be hidden before closure');
  const wrongPromise=waitFor(second,'quiz:answerReceived');second.emit('player:submitAnswer',{quizCode:created.quizCode,questionIndex:0,selectedOption:1});const wrong=await wrongPromise;assert.equal(wrong.isCorrect,false);assert.equal(wrong.points,0);
  const answerPromise=waitFor(player,'quiz:answerReceived');player.emit('player:submitAnswer',{quizCode:created.quizCode,questionIndex:0,selectedOption:0});const answer=await answerPromise;assert.equal(answer.isCorrect,true);assert.ok(answer.points>=500&&answer.points<=1000);
  const duplicate=waitFor(player,'quiz:error',e=>e.message.includes('already answered'));player.emit('player:submitAnswer',{quizCode:created.quizCode,questionIndex:0,selectedOption:0});await duplicate;
  const offlineRoster=waitFor(host,'quiz:playerJoined',data=>data.quizCode===created.quizCode&&data.players.some(p=>p.playerId===playerId&&!p.connected));player.disconnect();const offline=await offlineRoster;assert.equal(offline.players.length,3);assert.equal(offline.players.find(p=>p.playerId===playerId).score,answer.points);
  resumed=await connect(origins[1]);const restored=waitFor(resumed,'quiz:reconnected');resumed.emit('player:reconnect',{quizCode:created.quizCode,playerId});const restoreData=await restored;assert.equal(restoreData.hasAnswered,true);assert.equal(restoreData.room.players.length,3);assert.equal(restoreData.room.players.find(p=>p.playerId===playerId).score,answer.points);
  const ended=await waitFor(host,'quiz:questionEnded',undefined,12000);assert.equal(ended.question.correctOption,0);assert.equal(ended.stats.answered,2);assert.equal(ended.stats.correct,1);
  const late=waitFor(resumed,'quiz:error',e=>e.message.includes('closed'));resumed.emit('player:submitAnswer',{quizCode:created.quizCode,questionIndex:0,selectedOption:1});await late;
  const q2Player=waitFor(resumed,'quiz:question',event=>event.question.index===1);const q2Second=waitFor(second,'quiz:question',event=>event.question.index===1);const q2Third=waitFor(third,'quiz:question',event=>event.question.index===1);host.emit('host:nextQuestion',{quizCode:created.quizCode,hostId});const [nextPlayer,nextSecond,nextThird]=await Promise.all([q2Player,q2Second,q2Third]);assert.equal(nextPlayer.question.text,'Second synchronized question');assert.equal(nextSecond.endsAt,nextPlayer.endsAt);assert.equal(nextThird.endsAt,nextPlayer.endsAt);assert.equal(Object.hasOwn(nextPlayer.question,'correctOption'),false);
  const finalHost=waitFor(host,'quiz:ended',undefined,15000);const finalPlayer=waitFor(resumed,'quiz:ended',undefined,15000);const finalSecond=waitFor(second,'quiz:ended',undefined,15000);const finalThird=waitFor(third,'quiz:ended',undefined,15000);await waitFor(host,'quiz:questionEnded',event=>event.question.index===1,12000);host.emit('host:nextQuestion',{quizCode:created.quizCode,hostId});const [hostFinal,playerFinal,secondFinal,thirdFinal]=await Promise.all([finalHost,finalPlayer,finalSecond,finalThird]);assert.equal(hostFinal.leaderboard.length,3);assert.deepEqual(playerFinal.leaderboard,hostFinal.leaderboard);assert.deepEqual(secondFinal.leaderboard,hostFinal.leaderboard);assert.deepEqual(thirdFinal.leaderboard,hostFinal.leaderboard);
  const board=await (await fetch(`${base}/api/quizzes/${created.quizCode}/leaderboard`)).json();assert.equal(board.leaderboard[0].score,answer.points);assert.equal(board.leaderboard[0].correctAnswers,1);assert.equal(board.leaderboard[1].score,0);
  console.log('Smoke passed: three-player roster, shared Q1/Q2 deadlines, reconnect, final leaderboard, CORS and API GET/POST.');
 }finally{host.disconnect();player.disconnect();second.disconnect();third.disconnect();resumed?.disconnect()}
}
main().catch(error=>{console.error(error);process.exitCode=1});
