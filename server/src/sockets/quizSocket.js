const {
  rooms, rank, safeQuestion, publicRoom, persistPlayer, persistQuiz, persistAnswer,
} = require('../services/quizStore');

const TIMER_MS = 10000;

function register(io) {
  const fail = (socket, message) => socket.emit('quiz:error', { message });
  const broadcastRoom = room => io.to(room.quizCode).emit('quiz:room', publicRoom(room));
  const broadcastPlayers = room => io.to(room.quizCode).emit('quiz:playerJoined', {
    quizCode: room.quizCode,
    players: rank(room),
  });

  const closeQuestion = room => {
    if (room.status !== 'active') return;
    clearTimeout(room.timer);
    room.timer = null;
    const stats = room.stats.get(room.index) || { answered: 0, correct: 0 };
    io.to(room.quizCode).emit('quiz:questionEnded', {
      question: safeQuestion(room, true), stats, leaderboard: rank(room),
    });
    io.to(room.quizCode).emit('quiz:leaderboard', { leaderboard: rank(room) });
  };

  const startQuestion = room => {
    if (room.index >= room.questions.length) {
      room.status = 'ended';
      room.endsAt = null;
      persistQuiz(room, { status: 'ended', questionEndsAt: null });
      io.to(room.quizCode).emit('quiz:ended', { leaderboard: rank(room) });
      broadcastRoom(room);
      return;
    }
    room.status = 'active';
    room.startedAt = Date.now();
    room.endsAt = room.startedAt + TIMER_MS;
    room.answers.set(room.index, new Set());
    room.stats.set(room.index, { answered: 0, correct: 0 });
    persistQuiz(room, {
      status: 'active',
      currentQuestionIndex: room.index,
      questionStartedAt: new Date(room.startedAt),
      questionEndsAt: new Date(room.endsAt),
    });
    io.to(room.quizCode).emit('quiz:question', {
      quizCode: room.quizCode,
      room: publicRoom(room),
      question: safeQuestion(room),
      leaderboard: rank(room),
      startedAt: room.startedAt,
      endsAt: room.endsAt,
      totalTime: TIMER_MS / 1000,
    });
    broadcastRoom(room);
    room.timer = setTimeout(() => closeQuestion(room), TIMER_MS);
  };

  io.on('connection', socket => {
    socket.on('host:register', ({ quizCode, hostId } = {}) => {
      const room = rooms.get(String(quizCode || '').toUpperCase());
      if (!room || room.hostId !== hostId) return fail(socket, 'Host session is invalid.');
      room.hostSocket = socket.id;
      socket.join(room.quizCode);
      // Initial host registration always includes the current room roster.
      socket.emit('quiz:room', publicRoom(room));
    });

    socket.on('host:startQuiz', ({ quizCode, hostId } = {}) => {
      const room = rooms.get(String(quizCode || '').toUpperCase());
      if (!room || room.hostId !== hostId || room.hostSocket !== socket.id) return fail(socket, 'Only the quiz host can start this quiz.');
      if (room.status !== 'lobby') return fail(socket, 'Quiz has already started.');
      room.index = 0;
      startQuestion(room);
    });

    socket.on('host:nextQuestion', ({ quizCode, hostId } = {}) => {
      const room = rooms.get(String(quizCode || '').toUpperCase());
      if (!room || room.hostId !== hostId || room.hostSocket !== socket.id) return fail(socket, 'Only the quiz host can advance this quiz.');
      if (room.status !== 'active') return fail(socket, 'No active question.');
      if (Date.now() < room.endsAt) return fail(socket, 'Wait until the question timer ends.');
      closeQuestion(room);
      room.index += 1;
      startQuestion(room);
    });

    socket.on('host:endQuiz', ({ quizCode, hostId } = {}) => {
      const room = rooms.get(String(quizCode || '').toUpperCase());
      if (!room || room.hostId !== hostId || room.hostSocket !== socket.id) return fail(socket, 'Only the quiz host can end this quiz.');
      clearTimeout(room.timer);
      room.status = 'ended';
      room.endsAt = null;
      persistQuiz(room, { status: 'ended', questionEndsAt: null });
      io.to(room.quizCode).emit('quiz:ended', { leaderboard: rank(room) });
      broadcastRoom(room);
    });

    socket.on('player:joinQuiz', async ({ quizCode, playerId, name } = {}) => {
      const room = rooms.get(String(quizCode || '').toUpperCase());
      if (!room) return fail(socket, 'Quiz code not found.');
      if (typeof playerId !== 'string' || playerId.length < 8 || typeof name !== 'string' || name.trim().length < 1 || name.trim().length > 24) {
        return fail(socket, 'Enter a valid player name.');
      }
      if (room.status === 'ended') return fail(socket, 'This quiz has ended.');

      let player = room.players.get(playerId);
      const isNewPlayer = !player;
      const previousPlayer = player ? { ...player } : null;
      if (!player) {
        if (room.status !== 'lobby') return fail(socket, 'This quiz has already started.');
        player = {
          playerId, name: name.trim(), score: 0, correctAnswers: 0,
          connected: true, joinedAt: Date.now(), socketId: socket.id,
        };
        room.players.set(playerId, player);
      } else {
        player.name = name.trim();
        player.connected = true;
        player.socketId = socket.id;
      }

      try {
        // Persist in this quiz's players collection before announcing the join.
        await persistPlayer(room, player);
      } catch (error) {
        if (isNewPlayer) room.players.delete(playerId);
        else Object.assign(player, previousPlayer);
        return fail(socket, 'Could not save your player record. Please try again.');
      }

      socket.data.playerId = playerId;
      socket.data.quizCode = room.quizCode;
      socket.join(room.quizCode);
      const players = rank(room);
      socket.emit('quiz:joined', {
        playerId,
        room: publicRoom(room),
        players,
        question: room.status === 'active' ? safeQuestion(room, Date.now() >= room.endsAt) : null,
        closed: room.status === 'active' && Date.now() >= room.endsAt,
        hasAnswered: room.answers.get(room.index)?.has(playerId) || false,
      });
      broadcastPlayers(room);
      broadcastRoom(room);
    });

    socket.on('player:reconnect', async ({ quizCode, playerId } = {}) => {
      const room = rooms.get(String(quizCode || '').toUpperCase());
      const player = room?.players.get(playerId);
      if (!room || !player) return fail(socket, 'Saved player session was not found. Rejoin with your name.');
      const previousPlayer = { ...player };
      player.connected = true;
      player.socketId = socket.id;
      try {
        await persistPlayer(room, player);
      } catch (error) {
        Object.assign(player, previousPlayer);
        return fail(socket, 'Could not restore your player record. Please try again.');
      }
      socket.data.playerId = playerId;
      socket.data.quizCode = room.quizCode;
      socket.join(room.quizCode);
      socket.emit('quiz:reconnected', {
        room: publicRoom(room),
        players: rank(room),
        question: room.status === 'active' ? safeQuestion(room, Date.now() >= room.endsAt) : null,
        closed: room.status === 'active' && Date.now() >= room.endsAt,
        hasAnswered: room.answers.get(room.index)?.has(playerId) || false,
      });
      broadcastPlayers(room);
      broadcastRoom(room);
    });

    socket.on('player:submitAnswer', async ({ quizCode, questionIndex, selectedOption } = {}) => {
      const room = rooms.get(String(quizCode || '').toUpperCase());
      const player = room?.players.get(socket.data.playerId);
      if (!room || !player || socket.data.quizCode !== room.quizCode) return fail(socket, 'Join this quiz before answering.');
      if (room.status !== 'active' || questionIndex !== room.index || Date.now() >= room.endsAt) return fail(socket, 'This question is closed.');
      if (!Number.isInteger(selectedOption) || selectedOption < 0 || selectedOption > 3) return fail(socket, 'Choose one of the four answers.');
      const answered = room.answers.get(room.index);
      if (answered?.has(player.playerId)) return fail(socket, 'You have already answered this question.');

      const submittedAt = Date.now();
      const question = room.questions[room.index];
      const isCorrect = selectedOption === question.correctOption;
      const points = isCorrect ? 500 + Math.round(500 * Math.max(0, room.endsAt - submittedAt) / TIMER_MS) : 0;
      answered.add(player.playerId);
      try {
        await persistAnswer(room, {
          playerId: player.playerId, questionIndex: room.index, selectedOption,
          isCorrect, points, submittedAt: new Date(submittedAt),
        });
      } catch (error) {
        if (error.message === 'Answer already recorded.') return fail(socket, error.message);
        answered.delete(player.playerId);
        return fail(socket, 'Could not save your answer. Please try again.');
      }
      player.score += points;
      if (isCorrect) player.correctAnswers += 1;
      const stats = room.stats.get(room.index);
      stats.answered += 1;
      if (isCorrect) stats.correct += 1;
      try { await persistPlayer(room, player); } catch (error) { console.error('Player score persistence:', error.message); }
      socket.emit('quiz:answerReceived', { isCorrect, points, score: player.score });
      io.to(room.quizCode).emit('quiz:stats', stats);
      io.to(room.quizCode).emit('quiz:leaderboard', { leaderboard: rank(room) });
    });

    socket.on('disconnect', async () => {
      const room = rooms.get(socket.data.quizCode);
      const player = room?.players.get(socket.data.playerId);
      if (player && player.socketId === socket.id) {
        player.connected = false;
        try { await persistPlayer(room, player); } catch (error) { console.error('Player disconnect persistence:', error.message); }
        // Keep the player in the room roster and database with score/identity intact.
        broadcastPlayers(room);
        broadcastRoom(room);
      }
      for (const currentRoom of rooms.values()) {
        if (currentRoom.hostSocket === socket.id) currentRoom.hostSocket = null;
      }
    });
  });
}

module.exports = register;
