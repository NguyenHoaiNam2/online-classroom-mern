const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  assignmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment', required: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  fileUrl: { type: String, default: null },
  fileName: { type: String, default: null },
  textContent: { type: String, default: '' },
  answers: [{ type: Number }],
  isLate: { type: Boolean, default: false },
  grade: { type: Number, default: null, min: 0 },
  feedback: { type: String, default: '' },
  submittedAt: { type: Date, default: Date.now },
  gradedAt: { type: Date, default: null }
});

submissionSchema.index({ assignmentId: 1, studentId: 1 }, { unique: true });

module.exports = mongoose.model('Submission', submissionSchema);
