const {
  rooms,
  createQuiz,
  publicRoom,
  rank,
} = require("../services/quizStore");
exports.create = async (req, res) => {
  try {
    const hostId = req.body?.hostId;
    if (typeof hostId !== "string" || hostId.length < 8)
      return res
        .status(400)
        .json({ error: "A valid host session is required." });
    const room = await createQuiz({ ...req.body, hostId });
    res
      .status(201)
      .json({
        quizCode: room.quizCode,
        title: room.title,
        hostId: room.hostId,
      });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
};
exports.get = (req, res) => {
  const room = rooms.get(req.params.quizCode.toUpperCase());
  if (!room) return res.status(404).json({ error: "Quiz not found." });
  const data = publicRoom(room);
  delete data.players;
  res.json(data);
};
exports.leaderboard = (req, res) => {
  const room = rooms.get(req.params.quizCode.toUpperCase());
  if (!room) return res.status(404).json({ error: "Quiz not found." });
  res.json({ leaderboard: rank(room) });
};
