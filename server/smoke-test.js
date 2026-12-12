const assert = require('node:assert/strict');
const { io } = require('socket.io-client');
const base = process.env.TEST_SERVER_URL || 'http://localhost:5000';
const waitFor = (socket, event, predicate=()=>true, timeout=5000) => new Promise((resolve,reject)=>{const timer=setTimeout(()=>{socket.off(event,handler);reject(Error(`Timed out waiting for ${event}`))},timeout);const handler=data=>{if(!predicate(data))return;clearTimeout(timer);socket.off(event,handler);resolve(data)};socket.on(event,handler)});
const connect = () => new Promise((resolve,reject)=>{const socket=io(base,{reconnection:false,timeout:5000});socket.once('connect',()=>resolve(socket));socket.once('connect_error',reject)});
async function main(){
 const stamp=Date.now(),hostId=`host-${stamp}-session`, playerId=`player-${stamp}-session`, secondId=`second-${stamp}-session`;
 const response=await fetch(`${base}/api/quizzes`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:'Smoke Test Quiz',hostId,questions:[{text:'Select the correct answer',options:['Correct','Wrong','Wrong too','No'],correctOption:0}]})});
 assert.equal(response.status,201);const created=await response.json();assert.match(created.quizCode,/^[A-Z0-9]{6}$/);
 const host=await connect(),player=await connect(),second=await connect();let resumed;
 try{
  host.emit('host:register',{quizCode:created.quizCode,hostId});await waitFor(host,'quiz:room');
  const joinedPromise=waitFor(player,'quiz:joined');player.emit('player:joinQuiz',{quizCode:created.quizCode,playerId,name:'Smoke Player'});await joinedPromise;
  const secondJoined=waitFor(second,'quiz:joined');second.emit('player:joinQuiz',{quizCode:created.quizCode,playerId:secondId,name:'Wrong Answer'});await secondJoined;
  const questionPromise=waitFor(player,'quiz:question');host.emit('host:startQuiz',{quizCode:created.quizCode,hostId});const questionEvent=await questionPromise;
  assert.equal(Object.hasOwn(questionEvent.question,'correctOption'),false,'answer key must be hidden before closure');
  await waitFor(second,'quiz:question');const wrongPromise=waitFor(second,'quiz:answerReceived');second.emit('player:submitAnswer',{quizCode:created.quizCode,questionIndex:0,selectedOption:1});const wrong=await wrongPromise;assert.equal(wrong.isCorrect,false);assert.equal(wrong.points,0);
  const answerPromise=waitFor(player,'quiz:answerReceived');player.emit('player:submitAnswer',{quizCode:created.quizCode,questionIndex:0,selectedOption:0});const answer=await answerPromise;assert.equal(answer.isCorrect,true);assert.ok(answer.points>=500&&answer.points<=1000);
  const duplicate=waitFor(player,'quiz:error',e=>e.message.includes('already answered'));player.emit('player:submitAnswer',{quizCode:created.quizCode,questionIndex:0,selectedOption:0});await duplicate;
  player.disconnect();resumed=await connect();const restored=waitFor(resumed,'quiz:reconnected');resumed.emit('player:reconnect',{quizCode:created.quizCode,playerId});const restoreData=await restored;assert.equal(restoreData.hasAnswered,true);assert.equal(restoreData.room.players.find(p=>p.playerId===playerId).score,answer.points);
  const ended=await waitFor(host,'quiz:questionEnded',undefined,12000);assert.equal(ended.question.correctOption,0);assert.equal(ended.stats.answered,2);assert.equal(ended.stats.correct,1);
  const late=waitFor(resumed,'quiz:error',e=>e.message.includes('closed'));resumed.emit('player:submitAnswer',{quizCode:created.quizCode,questionIndex:0,selectedOption:1});await late;
  const board=await (await fetch(`${base}/api/quizzes/${created.quizCode}/leaderboard`)).json();assert.equal(board.leaderboard[0].score,answer.points);assert.equal(board.leaderboard[0].correctAnswers,1);assert.equal(board.leaderboard[1].score,0);
  console.log('Socket/API smoke passed: create, two-player join, broadcast, hidden key, correct/incorrect scoring, duplicate/late rejection, reconnect, reveal and leaderboard.');
 }finally{host.disconnect();player.disconnect();second.disconnect();resumed?.disconnect()}
}
main().catch(error=>{console.error(error);process.exitCode=1});
