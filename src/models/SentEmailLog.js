import mongoose from 'mongoose';

const sentEmailLogSchema = new mongoose.Schema({
  to: {
    type: String,
    required: true,
    trim: true
  },
  subject: {
    type: String,
    required: true,
    trim: true
  },
  body: {
    type: String,
    required: true
  },
  sentAt: {
    type: Date,
    default: Date.now
  }
});

export const SentEmailLog = mongoose.models.SentEmailLog || mongoose.model('SentEmailLog', sentEmailLogSchema);
export default SentEmailLog;
