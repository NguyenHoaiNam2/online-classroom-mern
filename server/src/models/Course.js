const mongoose = require('mongoose');

const materialSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  type: { type: String, enum: ['pdf', 'video', 'text'], required: true },
  contentOrUrl: { type: String, required: true },
  fileName: { type: String, default: null },
  createdAt: { type: Date, default: Date.now }
});

const courseSchema = new mongoose.Schema(
  {
    courseCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    maxStudents: { type: Number, default: 54, min: 1 },
    minStudents: { type: Number, default: 20, min: 1 },
    isActive: { type: Boolean, default: true },
    isLive: { type: Boolean, default: false },
    meetingUrl: { type: String, default: '' },
    schedule: {
      dayOfWeek: { type: Number, min: 2, max: 8, required: true },
      session: { type: String, enum: ['Sáng', 'Chiều', 'Tối'], required: true },
      periods: { type: Number, default: 3 },
      startTime: { type: String, required: true },
      endTime: { type: String, required: true },
      room: { type: String, default: 'Phòng Online' }
    },
    materials: [materialSchema],
    announcements: [
      {
        content: { type: String, required: true },
        createdAt: { type: Date, default: Date.now }
      }
    ]
  },
  { timestamps: true }
);

module.exports = mongoose.model('Course', courseSchema);
