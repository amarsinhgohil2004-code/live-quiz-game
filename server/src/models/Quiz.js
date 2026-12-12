const mongoose = require('mongoose');
const questionSchema = new mongoose.Schema({ text: { type: String, required: true }, options: { type: [String], required: true }, correctOption: { type: Number, required: true, select: false } });
const quizSchema = new mongoose.Schema({ title: { type: String, required: true }, quizCode: { type: String, required: true, unique: true, index: true }, hostId: { type: String, required: true }, questions: [questionSchema], status: { type: String, enum: ['lobby','active','ended'], default: 'lobby' }, currentQuestionIndex: { type: Number, default: -1 }, questionStartedAt: Date, questionEndsAt: Date }, { timestamps: true });
module.exports = mongoose.models.Quiz || mongoose.model('Quiz', quizSchema);
