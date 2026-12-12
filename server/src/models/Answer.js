const mongoose = require('mongoose');
const schema = new mongoose.Schema({ quizId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true }, playerId: { type: String, required: true }, questionIndex: { type: Number, required: true }, selectedOption: { type: Number, required: true }, isCorrect: { type: Boolean, required: true }, points: { type: Number, required: true }, submittedAt: { type: Date, required: true } });
schema.index({ quizId: 1, playerId: 1, questionIndex: 1 }, { unique: true });
module.exports = mongoose.models.Answer || mongoose.model('Answer', schema);
