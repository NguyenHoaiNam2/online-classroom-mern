const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema(
  {
    subjectCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    subjectName: { type: String, required: true, trim: true },
    credits: { type: Number, default: 3, min: 1 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Subject', subjectSchema);
