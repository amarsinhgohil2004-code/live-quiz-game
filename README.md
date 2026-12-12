# QuizArena – Real-Time Multiplayer Quiz Application

QuizArena is a real-time multiplayer quiz application that allows hosts to create and manage live quizzes while multiple players join using a unique quiz code. Players answer questions within a limited time, earn points based on correctness and response speed, and compete on a live leaderboard.

The application uses **React.js, Node.js, Express.js, Socket.IO, and MongoDB** to provide an interactive and real-time quiz experience.

## Features

### Host
- Create and manage quizzes.
- Add multiple-choice questions and answer options.
- Generate a unique quiz code for each quiz.
- Start and control quiz sessions.
- Display live player participation.
- View the leaderboard after questions.

### Player
- Join a quiz using a unique quiz code.
- Enter a player name.
- Receive questions in real time.
- Answer questions within the countdown timer.
- View scores and leaderboard rankings.
- Reconnect to an ongoing quiz and restore saved progress.

### Real-Time Quiz Functionality
- Real-time communication using Socket.IO.
- Server-authoritative countdown timer.
- Speed-based scoring system.
- One answer per player per question.
- Automatic question closure when time expires.
- Live leaderboard updates.
- Quiz-specific Socket.IO rooms.

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, JavaScript, Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js |
| Real-Time Communication | Socket.IO |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Version Control | Git, GitHub |
| API Testing | Postman |

## Project Structure

```text
Task-3-Live-Quiz-Game/
│
├── client/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── .env.example
│
├── server/
│   ├── src/
│   ├── package.json
│   └── .env.example
│
├── .gitignore
└── README.md
```

*The structure may vary slightly depending on the implementation.*

## Getting Started

Follow these steps to run QuizArena locally.

### Prerequisites

Make sure you have installed:

- Node.js (LTS version recommended)
- npm
- Git
- MongoDB Atlas account or a local MongoDB instance

### 1. Clone the Repository

```bash
git clone https://github.com/amarsinhgohil2004-code/live-quiz-game.git
```

Navigate to the project directory:

```bash
cd live-quiz-game
```

### 2. Backend Setup

Navigate to the server directory:

```bash
cd server
```

Install dependencies:

```bash
npm install
```

Create a `.env` file inside the server directory.

Add your environment variables:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
CLIENT_URL=http://localhost:5173,http://127.0.0.1:5173,http://172.17.96.1:5173
NODE_ENV=development
```

In development the server allows these three Vite origins by default. In production, set `NODE_ENV=production` and set `CLIENT_URL` to the comma-separated list of exact deployed frontend origins (for example, `https://quiz.example.com`). Express API requests, OPTIONS preflights, Socket.IO polling, and WebSocket upgrades use this same allowlist; CORS is not configured with `*`.

Replace `your_mongodb_connection_string` with your MongoDB Atlas connection string.

Start the backend:

```bash
npm run dev
```

### 3. Frontend Setup

Open another terminal and navigate to the client directory:

```bash
cd client
```

Install dependencies:

```bash
npm install
```

For local development, `client/.env.development` supplies these values automatically. For Vercel, configure both variables in the project's Environment Variables settings and redeploy:

```env
VITE_API_URL=https://your-render-service.onrender.com
VITE_SOCKET_URL=https://your-render-service.onrender.com
```

Set the API base URL without an `/api` suffix; the client adds the route path. The Socket.IO URL is the Render service origin.

### Deployment environment variables

On Render, configure:

```env
NODE_ENV=production
MONGO_URI=<your MongoDB Atlas connection string>
CLIENT_URL=https://<your-vercel-project>.vercel.app
```

Render supplies `PORT` to the Node service; the server listens on `process.env.PORT` (with 5000 as the local fallback). If you use multiple fixed Vercel frontend origins, put their exact origins in `CLIENT_URL`, comma-separated.

On Vercel, configure:

```env
VITE_API_URL=https://<your-render-service>.onrender.com
VITE_SOCKET_URL=https://<your-render-service>.onrender.com
```

Vite embeds these `VITE_*` values at build time. Set them for each Vercel environment you deploy and trigger a new deployment after changing them.

Start the frontend:

```bash
npm run dev
```

### 4. Open the Application

Visit the local frontend URL:

```text
http://localhost:5173
```

The backend normally runs at:

```text
http://localhost:5000
```

Check the actual URLs printed in your terminals.

## How It Works

1. The host creates a quiz and adds multiple-choice questions.
2. The backend stores quiz information in MongoDB.
3. A unique quiz code is generated.
4. Players join the quiz using the code.
5. The host starts the quiz.
6. The server broadcasts questions to connected players through Socket.IO.
7. Players submit their answers within the time limit.
8. The server validates answers and calculates scores.
9. The leaderboard is updated and broadcast to the quiz room.

## Scoring System

QuizArena uses a speed-based scoring approach.

Correct answers receive more points when submitted earlier.

Example scoring formula:

```text
Points = 500 + 500 × (Remaining Time / Total Time)
```

Incorrect answers receive zero points.

The server calculates the score to prevent clients from manipulating their own points.

## Database

QuizArena uses MongoDB with Mongoose for data persistence.

The database stores information such as:

- Quiz details and questions.
- Player information.
- Submitted answers.
- Scores and quiz progress.

MongoDB Atlas provides cloud-hosted database storage.

## Scalability and System Design

The application is designed with scalability considerations for handling large numbers of concurrent players.

Potential production scaling improvements include:

1. **Load Balancing:** Distribute incoming connections across multiple backend servers.
2. **Horizontal Scaling:** Run multiple Socket.IO server instances.
3. **Redis Adapter:** Share Socket.IO room events between server instances.
4. **Redis Caching:** Maintain frequently accessed leaderboard data.
5. **Database Optimization:** Use proper indexes and efficient database queries.
6. **Server-Side Validation:** Enforce timers, answer limits and scoring rules on the server.

These are architectural scaling strategies, not a claim that the application has been load-tested with 100,000 concurrent players.

## Security and Reliability

- Validate incoming requests on the backend.
- Enforce quiz and answer rules on the server.
- Prevent duplicate answer submissions.
- Keep database credentials in environment variables.
- Exclude sensitive environment files from version control.
- Persist important player and quiz information in MongoDB.

## Future Improvements

- Authentication for hosts and players.
- Private and scheduled quiz sessions.
- Advanced analytics and quiz reports.
- Redis-based distributed leaderboard.
- Automated load testing.
- Support for larger concurrent audiences.

## Author

**Amarsinh Gohil**

- GitHub: [amarsinhgohil2004-code](https://github.com/amarsinhgohil2004-code)
- LinkedIn: [Amarsinh Gohil](https://www.linkedin.com/in/amarsinh-gohil/)

---

**QuizArena – Making Live Quiz Competitions Interactive, Fast and Fair.**
