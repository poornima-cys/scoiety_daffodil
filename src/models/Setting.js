import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  value: {
    type: String,
    required: true,
    trim: true
  }
});

export const Setting = mongoose.models.Setting || mongoose.model('Setting', settingSchema);
export default Setting;
