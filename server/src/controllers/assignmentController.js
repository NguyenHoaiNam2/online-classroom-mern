const mongoose = require('mongoose');
const Course = require('../models/Course');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const { unlinkFileIfExists } = require('../utils/fileHelper');

const isValidObjectId = (id) =>
  Boolean(id) && mongoose.Types.ObjectId.isValid(id) && /^[0-9a-fA-F]{24}$/.test(String(id));

const createAssignment = async (req, res, next) => {
  try {
    const { courseId, type, title, description, dueDate, allowLateSubmission, maxScore, questions } = req.body;
    if (!courseId || !type || !title || !dueDate) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc' });
    }
    if (!isValidObjectId(courseId)) {
      return res.status(400).json({ success: false, message: 'ID lớp học không hợp lệ' });
    }
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học' });
    }
    if (!course.teacherId.equals(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền tạo bài tập cho lớp này' });
    }
    if (type === 'quiz') {
      if (!questions || !Array.isArray(questions) || questions.length === 0) {
        return res.status(400).json({ success: false, message: 'Bài tập trắc nghiệm phải có ít nhất 1 câu hỏi' });
      }
      for (const q of questions) {
        if (!q.questionText || !q.options || !Array.isArray(q.options) || q.options.length < 2) {
          return res.status(400).json({ success: false, message: 'Mỗi câu hỏi phải có nội dung và ít nhất 2 phương án' });
        }
        if (typeof q.correctIndex !== 'number' || q.correctIndex < 0 || q.correctIndex >= q.options.length) {
          return res.status(400).json({ success: false, message: 'Chỉ số đáp án đúng không hợp lệ' });
        }
      }
    }
    const assignment = new Assignment({
      courseId,
      type,
      title: title.trim(),
      description: description?.trim() || '',
      dueDate: new Date(dueDate),
      allowLateSubmission: allowLateSubmission !== false,
      maxScore: Number(maxScore) || 10,
      questions: type === 'quiz' ? questions : []
    });
    await assignment.save();
    res.status(201).json({ success: true, message: 'Tạo bài tập thành công', data: assignment });
  } catch (err) {
    next(err);
  }
};

const updateAssignment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'ID bài tập không hợp lệ' });
    }
    const assignment = await Assignment.findById(id).populate('courseId');
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy bài tập' });
    }
    if (!assignment.courseId.teacherId.equals(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền sửa bài tập này' });
    }
    const { title, description, dueDate, allowLateSubmission } = req.body;
    if (title !== undefined) assignment.title = title.trim();
    if (description !== undefined) assignment.description = description.trim();
    if (dueDate !== undefined) assignment.dueDate = new Date(dueDate);
    if (allowLateSubmission !== undefined) assignment.allowLateSubmission = Boolean(allowLateSubmission);
    await assignment.save();
    res.json({ success: true, message: 'Cập nhật bài tập thành công', data: assignment });
  } catch (err) {
    next(err);
  }
};

const deleteAssignment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'ID bài tập không hợp lệ' });
    }
    const assignment = await Assignment.findById(id).populate('courseId');
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy bài tập' });
    }
    if (!assignment.courseId.teacherId.equals(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xóa bài tập này' });
    }
    const submissions = await Submission.find({ assignmentId: id });
    for (const sub of submissions) {
      if (sub.fileUrl) {
        await unlinkFileIfExists(sub.fileUrl, 'submissions');
      }
    }
    await Submission.deleteMany({ assignmentId: id });
    await Assignment.findByIdAndDelete(id);
    res.json({ success: true, message: 'Xóa bài tập và bài nộp liên quan thành công' });
  } catch (err) {
    next(err);
  }
};

const getSubmissions = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'ID bài tập không hợp lệ' });
    }
    const assignment = await Assignment.findById(id).populate('courseId');
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy bài tập' });
    }
    if (!assignment.courseId.teacherId.equals(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xem bài nộp của bài tập này' });
    }
    const submissions = await Submission.find({ assignmentId: id })
      .populate('studentId', 'userCode name email')
      .sort({ submittedAt: -1 });
    res.json({ success: true, message: 'Lấy danh sách bài nộp thành công', data: submissions });
  } catch (err) {
    next(err);
  }
};

const getAssignmentDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'ID bài tập không hợp lệ' });
    }
    const assignment = await Assignment.findById(id).populate('courseId', 'teacherId');
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy bài tập' });
    }
    const isTeacher = assignment.courseId.teacherId.equals(req.user._id);
    const isAdmin = req.user.role === 'admin';
    let mySubmission = null;
    if (req.user.role === 'student') {
      mySubmission = await Submission.findOne({ assignmentId: id, studentId: req.user._id });
    }
    let data = assignment.toObject();
    if (data.type === 'quiz' && !isTeacher && !isAdmin && !mySubmission) {
      data.questions = data.questions?.map(q => {
        const { correctIndex, ...rest } = q;
        return rest;
      });
    }
    if (mySubmission) {
      data.mySubmission = mySubmission;
    }
    res.json({ success: true, message: 'Lấy chi tiết bài tập thành công', data });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createAssignment,
  updateAssignment,
  deleteAssignment,
  getSubmissions,
  getAssignmentDetail
};