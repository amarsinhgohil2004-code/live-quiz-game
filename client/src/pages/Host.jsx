import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock3, Copy, Play, Plus, Trash2, Users } from 'lucide-react';
import { createQuiz } from '../services/api';
import { createSecureId } from '../services/secureId';
import { socket } from '../services/socket';
import { useQuiz } from '../context/QuizContext';
import Leaderboard from '../components/Leaderboard';

const samples = [
  ['Which language runs natively in the browser?', ['Java', 'JavaScript', 'Python', 'C++'], 1],
  ['What does CPU stand for?', ['Central Process Unit', 'Central Processing Unit', 'Computer Personal Unit', 'Core Program Utility'], 1],
  ['Which data structure follows FIFO order?', ['Stack', 'Tree', 'Queue', 'Graph'], 2],
  ['What does HTML stand for?', ['HyperText Markup Language', 'High Transfer Machine Language', 'Hyper Tool Multi Language', 'Home Text Markup Language'], 0],
  ['Which number is the binary representation of decimal 5?', ['100', '101', '110', '111'], 1],
];
const blank = () => ({ text: '', options: ['', '', '', ''], correctOption: 0 });

export default function Host() {
  const [title, setTitle] = useState('Friday Night Trivia');
  const [questions, setQuestions] = useState([blank()]);
  const [created, setCreated] = useState(null);
  const [players, setPlayers] = useState([]);
  const [live, setLive] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { saveSession } = useQuiz();

  const update = (index, fn) => setQuestions(old => old.map((q, i) => i === index ? fn(q) : q));
  const loadDemo = () => {
    setTitle('The Curious Minds Quiz');
    setQuestions(samples.map(([text, options, correctOption]) => ({ text, options: [...options], correctOption })));
    setError('');
  };
  async function makeQuiz() {
    setError(''); setLoading(true);
    try {
      const hostId = createSecureId();
      const result = await createQuiz({ title, hostId, questions });
      saveSession({ role: 'host', quizCode: result.quizCode, hostId });
      setCreated(result);
      socket.connect();
      socket.emit('host:register', { quizCode: result.quizCode, hostId });
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  }
  useEffect(() => {
    if (!created) return;
    const room = data => { if (data.quizCode === created.quizCode) { setLive(data); setPlayers(data.players || []); } };
    const joined = data => {
      if (data.quizCode === created.quizCode) setPlayers(data.players || []);
    };
    const board = data => setPlayers(data.leaderboard || []);
    const ended = data => setPlayers(data.leaderboard || []);
    const questionEnded = data => setStats(data.stats);
    const nextQuestion = () => setStats(null);
    const socketError = data => setError(data.message);
    socket.on('quiz:room', room); socket.on('quiz:playerJoined', joined);
    socket.on('quiz:leaderboard', board); socket.on('quiz:questionEnded', questionEnded);
    socket.on('quiz:stats', setStats); socket.on('quiz:question', nextQuestion);
    socket.on('quiz:error', socketError); socket.on('quiz:ended', ended);
    return () => {
      socket.off('quiz:room', room); socket.off('quiz:playerJoined', joined);
      socket.off('quiz:leaderboard', board); socket.off('quiz:questionEnded', questionEnded);
      socket.off('quiz:stats', setStats); socket.off('quiz:question', nextQuestion);
      socket.off('quiz:error', socketError); socket.off('quiz:ended', ended);
    };
  }, [created]);

  const control = event => socket.emit(event, { quizCode: created.quizCode, hostId: created.hostId });
  const copy = () => navigator.clipboard?.writeText(created.quizCode);
  return <div className="page-wrap">
    <Link className="back-link" to="/"><ArrowLeft size={15}/> Back home</Link>
    <div className="page-heading"><div className="eyebrow">HOST YOUR OWN</div><h1>Build your <span>arena.</span></h1><p>Bring a few good questions. We'll bring the competition.</p></div>
    {!created ? <div className="host-layout">
      <section className="panel editor-panel">
        <div className="panel-heading"><div><h2>Set up your quiz</h2><p>Give your game a name and add your questions.</p></div><button className="button subtle small" onClick={loadDemo}>Load demo quiz</button></div>
        <label className="field-label">QUIZ TITLE</label><input className="input" value={title} maxLength={100} onChange={e => setTitle(e.target.value)} placeholder="e.g. Friday Night Trivia"/>
        {questions.map((q, i) => <div className="question-editor" key={i}>
          <div className="question-editor-top"><b>QUESTION {String(i + 1).padStart(2, '0')}</b>{questions.length > 1 && <button className="icon-button danger" onClick={() => setQuestions(questions.filter((_, j) => j !== i))} aria-label="Remove question"><Trash2 size={16}/></button>}</div>
          <input className="input question-input" value={q.text} onChange={e => update(i, x => ({ ...x, text: e.target.value }))} placeholder="Type your question..."/>
          <div className="option-grid">{q.options.map((option, j) => <div className={`option-input ${q.correctOption === j ? 'selected' : ''}`} key={j}>
            <button onClick={() => update(i, x => ({ ...x, correctOption: j }))} title="Mark correct answer" className="option-letter">{String.fromCharCode(65 + j)}</button>
            <input value={option} onChange={e => update(i, x => ({ ...x, options: x.options.map((v, k) => k === j ? e.target.value : v) }))} placeholder={`Answer ${String.fromCharCode(65 + j)}`}/>
            {q.correctOption === j && <CheckCircle2 size={14}/>}
          </div>)}</div><div className="answer-hint">Select the letter of the correct answer</div>
        </div>)}
        <button className="add-question" onClick={() => setQuestions([...questions, blank()])}><Plus size={17}/> Add another question</button>
        {error && <div className="alert error">{error}</div>}
        <button className="button primary full" disabled={loading} onClick={makeQuiz}>{loading ? 'Creating arena…' : 'Create quiz room'} <Play size={16}/></button>
      </section>
      <aside className="host-aside"><div className="panel tip-panel"><div className="tip-icon"><Clock3/></div><h3>Quick rounds, big energy.</h3><p>Every question has a 10-second timer. Faster correct answers score more points.</p></div><div className="panel tip-panel"><div className="tip-icon blue-icon"><Users/></div><h3>Bring your people.</h3><p>Share your unique room code. Everyone can join from their own phone or laptop.</p></div></aside>
    </div> : <div className="host-layout">
      <section className="panel host-live">
        <div className="panel-heading"><div><span className={`status-tag ${live?.status === 'active' ? 'is-live' : ''}`}><i/>{live?.status === 'active' ? 'QUIZ LIVE' : live?.status === 'ended' ? 'QUIZ ENDED' : 'WAITING ROOM'}</span><h2>{created.title}</h2><p>{players.length} {players.length === 1 ? 'player' : 'players'} in the arena</p></div><span className="host-badge">HOST</span></div>
        <div className="code-card"><small>YOUR QUIZ CODE</small><div>{created.quizCode}<button onClick={copy} title="Copy code"><Copy size={17}/></button></div><p>Share this code with your players</p></div>
        {live?.question && <div className="current-question"><div className="question-meta">QUESTION {live.question.index + 1} / {live.question.total}</div><h3>{live.question.text}</h3><div className="host-options">{live.question.options.map((x, i) => <span key={i}><b>{String.fromCharCode(65 + i)}</b>{x}</span>)}</div><div className="deadline-note"><Clock3 size={15}/> 10-second round in progress</div>{stats && <div className="host-stats">{stats.answered} answers in · {stats.correct} correct</div>}</div>}
        {error && <div className="alert error">{error}</div>}
        <div className="live-controls">{live?.status === 'lobby' ? <button className="button primary full" disabled={!players.length} onClick={() => control('host:startQuiz')}><Play size={16} fill="currentColor"/> Start quiz</button> : live?.status === 'active' ? <><button className="button secondary full" onClick={() => control('host:nextQuestion')}>Next question <Play size={16}/></button><button className="text-link center" onClick={() => control('host:endQuiz')}>End quiz now</button></> : <Link to="/" className="button primary full">Finish and return home</Link>}</div>
      </section>
      <aside className="panel players-panel"><div className="players-header"><div><h3>In the arena</h3><p>Players update live</p></div><span className="player-count">{players.length}</span></div>
        {players.length === 0 ? <div className="waiting-empty"><div className="waiting-orbit"><Users/></div><b>It's quiet in here…</b><p>Share your quiz code<br/>to invite your players.</p></div> : <div className="host-player-list">{players.map(p => <div className="host-player" key={p.playerId}><span className="avatar">{p.name.slice(0, 1).toUpperCase()}</span><span>{p.name}{live?.status !== 'lobby' && <small>{p.score} points</small>}</span><i className={p.connected ? 'connected' : ''}/></div>)}</div>}
        {live?.status === 'ended' && <div className="host-final"><h3>Final standings</h3><Leaderboard players={players}/></div>}
      </aside>
    </div>}
  </div>;
}
