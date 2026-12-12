require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const connectDatabase = require('./config/database');
const { corsOptions, isOriginAllowed } = require('./config/cors');
const routes = require('./routes/quizRoutes');
const errorHandler = require('./middleware/errorHandler');
const sockets = require('./sockets/quizSocket');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: corsOptions,
  // Socket.IO's CORS settings cover polling; this also checks WebSocket upgrades.
  allowRequest: (request, callback) => callback(null, isOriginAllowed(request.headers.origin)),
});

// The cors middleware answers OPTIONS preflights before body parsing and routes.
app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
app.get('/api/health', (req, res) => res.json({
  status: 'ok',
  database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  time: new Date().toISOString(),
}));
app.use('/api/quizzes', routes);
app.use(errorHandler);
sockets(io);

const port = Number(process.env.PORT) || 5000;
async function startServer() {
  const databaseConnected = await connectDatabase(process.env.MONGO_URI);
  if (process.env.NODE_ENV === 'production' && !databaseConnected) {
    console.error('Production startup stopped: MongoDB must be connected; refusing to use in-memory quiz state.');
    process.exitCode = 1;
    return;
  }
  server.listen(port, () => console.log(`QuizArena server listening on ${port}`));
}

startServer().catch(error => {
  console.error('Server startup failed:', error.message);
  process.exitCode = 1;
});
