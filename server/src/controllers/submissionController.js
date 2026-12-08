const mongoose = require('mongoose');
const Course = require('../models/Course');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Enrollment = require('../models/Enrollment');
const { resolveUploadPath, unlinkFileIfExists } = require('../utils/fileHelper');

const isValidObjectId = (id) =>
  Boolean(id) && mongoose.Types.ObjectId.isValid(id) && /^[0-9a-fA-F]{24}$/.test(String(id));

const createSubmission = async (req, res, next) => {
  try {
    let { assignmentId, textContent, answers } = req.body;
    if (typeof answers === 'string') {
      try {
        answers = JSON.parse(answers);
      } catch {
        // leave invalid so quiz validation handles it cleanly
      }
    }
    if (!isValidObjectId(assignmentId)) {
      if (req.file) await unlinkFileIfExists(req.file.path, 'submissions');
      return res.status(400).json({ success: false, message: 'ID bài tập không hợp lệ' });
    }
    const assignment = await Assignment.findById(assignmentId).populate('courseId');
    if (!assignment) {
      if (req.file) await unlinkFileIfExists(req.file.path, 'submissions');
      return res.status(404).json({ success: false, message: 'Không tìm thấy bài tập' });
    }
    const enrollment = await Enrollment.findOne({ studentId: req.user._id, courseId: assignment.courseId._id });
    if (!enrollment) {
      if (req.file) await unlinkFileIfExists(req.file.path, 'submissions');
      return res.status(403).json({ success: false, message: 'Bạn chưa đăng ký lớp học này' });
    }
    const now = new Date();
    const isLate = now > assignment.dueDate;
    if (isLate && !assignment.allowLateSubmission) {
      if (req.file) await unlinkFileIfExists(req.file.path, 'submissions');
      return res.status(400).json({ success: false, message: 'Đã quá hạn nộp bài và không cho phép nộp trễ' });
    }
    if (assignment.type === 'quiz') {
      if (req.file) await unlinkFileIfExists(req.file.path, 'submissions');
      const existing = await Submission.findOne({ assignmentId, studentId: req.user._id });
      if (existing) {
        return res.status(400).json({ success: false, message: 'Bài tập trắc nghiệm chỉ được làm một lần' });
      }
      if (!answers || !Array.isArray(answers) || answers.length !== assignment.questions.length) {
        return res.status(400).json({ success: false, message: 'Số lượng đáp án không khớp' });
      }
      let score = 0;
      const numericAnswers = answers.map((a) => Number(a));
      for (let i = 0; i < assignment.questions.length; i++) {
        if (numericAnswers[i] === Number(assignment.questions[i].correctIndex)) {
          score += assignment.maxScore / assignment.questions.length;
        }
      }
      answers = numericAnswers;
      score = Math.round(score * 100) / 100;
      const submission = new Submission({
        assignmentId,
        studentId: req.user._id,
        answers,
        isLate,
        grade: score,
        gradedAt: new Date()
      });
      await submission.save();
      return res.status(201).json({ success: true, message: 'Nộp bài trắc nghiệm thành công', data: submission });
    }
    if (assignment.type === 'file_text') {
      const existing = await Submission.findOne({ assignmentId, studentId: req.user._id });
      if (existing && existing.grade !== null) {
        if (req.file) await unlinkFileIfExists(req.file.path, 'submissions');
        return res.status(400).json({ success: false, message: 'Bài tập đã được chấm điểm, không thể nộp lại' });
      }
      if (existing) {
        if (req.file && existing.fileUrl) {
          await unlinkFileIfExists(existing.fileUrl, 'submissions');
        }
        existing.textContent = textContent?.trim() || '';
        existing.fileUrl = req.file ? req.file.filename : existing.fileUrl;
        existing.fileName = req.file ? req.file.originalname : existing.fileName;
        existing.isLate = isLate;
        existing.submittedAt = new Date();
        await existing.save();
        return res.json({ success: true, message: 'Nộp lại bài tập thành công', data: existing });
      }
      const submission = new Submission({
        assignmentId,
        studentId: req.user._id,
        textContent: textContent?.trim() || '',
        fileUrl: req.file ? req.file.filename : null,
        fileName: req.file ? req.file.originalname : null,
        isLate
      });
      await submission.save();
      return res.status(201).json({ success: true, message: 'Nộp bài tập thành công', data: submission });
    }
    if (req.file) await unlinkFileIfExists(req.file.path, 'submissions');
    return res.status(400).json({ success: false, message: 'Loại bài tập không hợp lệ' });
  } catch (err) {
    if (req.file) await unlinkFileIfExists(req.file.path, 'submissions');
    next(err);
  }
};

const gradeSubmission = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { grade, feedback } = req.body;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'ID bài nộp không hợp lệ' });
    }
    if (grade === null || grade === undefined || typeof grade !== 'number') {
      return res.status(400).json({ success: false, message: 'Điểm số không hợp lệ' });
    }
    const submission = await Submission.findById(id).populate({
      path: 'assignmentId',
      populate: { path: 'courseId' }
    });
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy bài nộp' });
    }
    if (!submission.assignmentId.courseId.teacherId.equals(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền chấm bài nộp này' });
    }
    if (grade < 0 || grade > submission.assignmentId.maxScore) {
      return res.status(400).json({ success: false, message: `Điểm phải từ 0 đến ${submission.assignmentId.maxScore}` });
    }
    submission.grade = grade;
    submission.feedback = feedback?.trim() || '';
    submission.gradedAt = new Date();
    await submission.save();
    res.json({ success: true, message: 'Chấm điểm thành công', data: submission });
  } catch (err) {
    next(err);
  }
};

const downloadSubmission = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'ID bài nộp không hợp lệ' });
    }
    const submission = await Submission.findById(id).populate({
      path: 'assignmentId',
      populate: { path: 'courseId' }
    });
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy bài nộp' });
    }
    const isOwner = submission.studentId.equals(req.user._id);
    const isTeacher = submission.assignmentId.courseId.teacherId.equals(req.user._id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isTeacher && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền tải file này' });
    }
    if (!submission.fileUrl) {
      return res.status(404).json({ success: false, message: 'Bài nộp không có file đính kèm' });
    }
    const filePath = resolveUploadPath('submissions', submission.fileUrl);
    if (!filePath) {
      return res.status(404).json({ success: false, message: 'File không tồn tại trên server' });
    }
    const originalName = submission.fileName || 'submission';
    const encodedName = encodeURIComponent(originalName);
    res.setHeader('Content-Disposition', `attachment; filename="${encodedName}"; filename*=UTF-8''${encodedName}`);
    res.download(filePath, (err) => {
      if (err) {
        console.error('Download error:', err);
        if (!res.headersSent) {
          res.status(500).json({ success: false, message: 'Lỗi tải file' });
        }
      }
    });
  } catch (err) {
    next(err);
  }
};

const getSubmissionDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'ID bài nộp không hợp lệ' });
    }
    const submission = await Submission.findById(id)
      .populate('studentId', 'userCode name email')
      .populate({
        path: 'assignmentId',
        populate: { path: 'courseId', select: 'teacherId' }
      });
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy bài nộp' });
    }
    const isOwner = submission.studentId._id.equals(req.user._id);
    const isTeacher = submission.assignmentId.courseId.teacherId.equals(req.user._id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isTeacher && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xem bài nộp này' });
    }
    res.json({ success: true, message: 'Lấy chi tiết bài nộp thành công', data: submission });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createSubmission,
  gradeSubmission,
  downloadSubmission,
  getSubmissionDetail
};