import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Hash, UserRound, Users } from 'lucide-react';
import { createSecureId } from '../services/secureId';
import { socket } from '../services/socket';
import { useQuiz } from '../context/QuizContext';

function normalizedName(name) {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export default function Join() {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { saveSession } = useQuiz();
  const nav = useNavigate();

  function join(event) {
    event.preventDefault();
    setError('');
    const cleanName = name.trim();
    const quizCode = code.toUpperCase();
    if (cleanName.length < 1 || cleanName.length > 24) {
      setError('Your name should be 1–24 characters.');
      return;
    }
    if (!/^[A-Z0-9]{6}$/.test(quizCode)) {
      setError('Enter a six-character quiz code.');
      return;
    }

    setBusy(true);
    let playerId;
    try {
      // Local storage is shared by same-origin tabs. Scope identities to a
      // quiz and name so different players in separate windows stay distinct.
      const cleanIdentityName = normalizedName(cleanName);
      const key = `qa-player-id:${quizCode}:${encodeURIComponent(cleanIdentityName)}`;
      let priorSession = null;
      try { priorSession = JSON.parse(localStorage.getItem('qa-session') || 'null'); } catch {}
      const previousId = priorSession?.role === 'player'
        && priorSession.quizCode === quizCode
        && normalizedName(priorSession.name || '') === cleanIdentityName
        ? priorSession.playerId
        : null;
      playerId = localStorage.getItem(key) || previousId || createSecureId();
      localStorage.setItem(key, playerId);
    } catch (storageError) {
      setBusy(false);
      setError(storageError.message);
      return;
    }

    const onJoined = () => {
      socket.off('quiz:joined', onJoined);
      socket.off('quiz:error', onError);
      saveSession({ role: 'player', playerId, name: cleanName, quizCode });
      setBusy(false);
      nav('/play');
    };
    const onError = data => {
      socket.off('quiz:error', onError);
      socket.off('quiz:joined', onJoined);
      setBusy(false);
      setError(data.message);
    };
    socket.connect();
    socket.once('quiz:joined', onJoined);
    socket.once('quiz:error', onError);
    socket.emit('player:joinQuiz', { quizCode, playerId, name: cleanName });
  }

  return <div className="page-wrap narrow-page">
    <Link className="back-link" to="/"><ArrowLeft size={15}/> Back home</Link>
    <div className="join-card panel">
      <div className="join-icon"><Users size={25}/></div>
      <div className="eyebrow">YOUR SEAT IS WAITING</div>
      <h1>Join the <span>arena.</span></h1>
      <p>Enter your name and the six-character code from your host.</p>
      <form onSubmit={join}>
        <label className="field-label">YOUR NAME</label>
        <div className="input-with-icon"><UserRound size={17}/><input value={name} maxLength={24} onChange={event => setName(event.target.value)} placeholder="What should we call you?"/></div>
        <label className="field-label">QUIZ CODE</label>
        <div className="input-with-icon code-input"><Hash size={17}/><input value={code} maxLength={6} onChange={event => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="E.g. QZ7K2P"/></div>
        {error && <div className="alert error">{error}</div>}
        <button className="button primary full" disabled={busy}>{busy ? 'Finding your room…' : 'Join the quiz'} <ArrowRight size={17}/></button>
      </form>
      <div className="join-footnote">No account needed. Just bring your best guesses.</div>
    </div>
    <div className="join-side-note"><span className="live-dot"/> 10-second questions <i/> Speed earns bonus points</div>
  </div>;
}
