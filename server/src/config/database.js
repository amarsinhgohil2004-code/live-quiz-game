const mongoose = require('mongoose');
async function connectDatabase(uri) {
  if (!uri) { console.log('MONGO_URI not set; running with in-memory quiz state.'); return false; }
  try { await mongoose.connect(uri); console.log('MongoDB connected'); return true; }
  catch (error) { console.error('MongoDB connection failed:', error.message); return false; }
}
module.exports = connectDatabase;
