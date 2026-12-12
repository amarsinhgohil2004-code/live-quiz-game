const mongoose = require('mongoose');
const schema = new mongoose.Schema({ playerId: { type: String, required: true }, quizId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true }, name: { type: String, required: true }, score: { type: Number, default: 0 }, correctAnswers: { type: Number, default: 0 }, connected: { type: Boolean, default: false }, joinedAt: { type: Date, default: Date.now } });
schema.index({ quizId: 1, playerId: 1 }, { unique: true });
module.exports = mongoose.models.Player || mongoose.model('Player', schema);
