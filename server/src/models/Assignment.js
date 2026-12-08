const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  questionText: { type: String, required: true },
  options: [{ type: String, required: true }],
  correctIndex: { type: Number, required: true, min: 0, max: 3 }
});

const assignmentSchema = new mongoose.Schema(
  {
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    type: { type: String, enum: ['file_text', 'quiz'], default: 'file_text' },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    dueDate: { type: Date, required: true },
    allowLateSubmission: { type: Boolean, default: true },
    maxScore: { type: Number, default: 10, min: 1 },
    questions: [questionSchema]
  },
  { timestamps: true }
);

module.exports = mongoose.model('Assignment', assignmentSchema);
