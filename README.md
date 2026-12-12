# QuizArena

QuizArena is a real-time multiplayer quiz prototype. A host creates a room and shares a six-character code; players join in separate browser windows, answer timed multiple-choice questions, and follow the leaderboard live.

## Features

- Host quiz builder with four answer options, editable/removable questions, and a five-question programming demo.
- Live waiting room, connected-player list, host controls, and six-character room code.
- Socket.IO multiplayer delivery and server-authoritative 10-second question deadline.
- One answer per player per question; server-side correctness and speed scoring. Correct answers are hidden until closure.
- Live and final leaderboards, with deterministic score/correct-count/join-time ranking.
- Stable player ID in localStorage and reconnection to restore score and active question state.
- Express REST API, Mongoose schemas/indexes, configurable CORS, and health endpoint.

## Tech stack

React, Vite, JavaScript/JSX, Tailwind CSS, React Router, Socket.IO Client, Lucide React; Node.js, Express, Socket.IO, Mongoose and MongoDB.

## Structure

```text
client/src/{components,pages,context,services}/
server/src/{config,models,routes,controllers,sockets,services,middleware}/
```

## Requirements and setup

Use Node.js 18+ and npm. Open PowerShell in the project folder.

```powershell
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
cd server
npm install
cd ../client
npm install
```

In `server/.env`, set `PORT=5000`, `CLIENT_URL=http://localhost:5173`, and optionally `MONGO_URI` to your MongoDB Atlas connection string. Leave the example value out of a real configuration. `client/.env` uses `VITE_SERVER_URL=http://localhost:5000`. Never put database credentials in the client environment.

Start the backend in one PowerShell window:

```powershell
cd server
npm run dev
```

Start the frontend in another window:

```powershell
cd client
npm run dev
```

Open `http://localhost:5173`. Verify the API at `http://localhost:5000/api/health`.

## Demo

1. In browser window one, choose **Host a quiz**, click **Load demo quiz**, then **Create quiz room**.
2. Copy the six-character code. In browser window two (or a private window), choose **Join a game**, enter a name and code.
3. The host sees the player join and starts the game. Try a correct and an incorrect answer; the server closes each round after ten seconds and awards speed points.
4. Host may advance after a round closes, or end the game. The leaderboard and final results are shared across connected windows.

## API

- `GET /api/health` reports service and Mongo connection state.
- `POST /api/quizzes` accepts `{title, hostId, questions:[{text, options:[four strings], correctOption:0..3}]}`.
- `GET /api/quizzes/:quizCode` returns public quiz metadata and never returns correct answers.
- `GET /api/quizzes/:quizCode/leaderboard` returns current rankings.

## Socket events

Host: `host:register`, `host:startQuiz`, `host:nextQuestion`, `host:endQuiz`.
Player: `player:joinQuiz`, `player:reconnect`, `player:submitAnswer`.
Server broadcasts `quiz:room`, `quiz:playerJoined`, `quiz:question`, `quiz:questionEnded`, `quiz:leaderboard`, `quiz:ended`; acknowledgements/errors use `quiz:joined`, `quiz:reconnected`, `quiz:answerReceived`, and `quiz:error`.

The host is registered against a generated host session ID stored in browser localStorage. This prototype mechanism helps keep ordinary players from invoking host controls, but it is not production authentication and can be copied by a determined user.

## Scoring

The server records the question start and end time (10 seconds). At receipt, a correct answer earns `500 + round(500 Ã— remainingTime / 10 seconds)` points, from 500 to 1,000. Incorrect answers earn zero. Client timestamps and scores are ignored. Late, duplicate, malformed, or out-of-state submissions are rejected. Correct answers are sent only after the deadline.

## Database models

- **Quiz**: title, unique quiz code, host session ID, questions (correct option excluded from default reads), status, current index and question timestamps.
- **Player**: player ID, quiz reference, display name, score, correct-answer count, connection flag and join time; unique `{quizId, playerId}` index.
- **Answer**: quiz/player/question, selected option, correctness, points and server submission time; unique `{quizId, playerId, questionIndex}` index.

The game room is held in server memory for this interview prototype. MongoDB persistence stores quiz, player and answer records when configured, but does not hydrate active rooms after a server restart. MongoDB is optional for local demo; live Atlas connectivity requires a valid URI and network access. In a multi-instance or adversarial deployment, persistence must be coordinated with atomic scoring/transactions or an authoritative queue; the in-memory game state currently assumes one Node process.

## Checks

```powershell
cd server; npm run check
cd ../client; npm run build
```

Run `npm run test:smoke` from `server` while the backend is running to verify room creation, join, broadcast, hidden answer key, scoring, duplicate/late rejection, answer reveal and leaderboard. Manual demo in two browser windows covers the full UI flow and reconnect. Database connectivity is reported by `/api/health` and server logs when a valid `MONGO_URI` is configured.

## How to Scale to 100,000 Concurrent Players

This is a proposed production architecture, not a load-tested feature of this prototype:

1. Run multiple Socket.IO server instances horizontally and scale based on connection and event load.
2. Add the Socket.IO Redis Adapter and Redis Pub/Sub so room events reach sockets connected to any instance.
3. Put a load balancer in front with WebSocket upgrade support, health checks, and appropriate connection timeouts (or use a managed realtime gateway).
4. Keep deadlines based on server-authoritative timestamps; synchronize clocks and include the same absolute deadline in every broadcast.
5. Process answer submissions through bounded queues with backpressure and idempotency keys; preserve the one-answer rule under concurrent load.
6. Cache hot leaderboards in Redis and use MongoDB for durable quiz, player, and answer persistence.

## Known limitations

- Active game state is in process memory and is lost on restart; a restart also disconnects active rounds.
- The demo assumes a single server instance; Redis adapter, load balancing and distributed coordination are not installed.
- Host session IDs are not secure user authentication. There are no accounts, moderation tools, or quiz editing after creation.
- Questions are advanced by the host after the ten-second result view; host can end early.
- Database tests require a configured reachable MongoDB instance. This app does not include credentials.
