const mongoose = require('mongoose');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const escapeRegex = require('../utils/escapeRegex');

const isValidObjectId = (id) =>
  Boolean(id) && mongoose.Types.ObjectId.isValid(id) && /^[0-9a-fA-F]{24}$/.test(String(id));

const hasScheduleConflict = (schedule1, schedule2) => {
  if (!schedule1 || !schedule2) return false;
  if (schedule1.dayOfWeek !== schedule2.dayOfWeek) return false;
  if (schedule1.session !== schedule2.session) return false;
  const s1Start = schedule1.startTime || '00:00';
  const s1End = schedule1.endTime || '23:59';
  const s2Start = schedule2.startTime || '00:00';
  const s2End = schedule2.endTime || '23:59';
  return s1Start < s2End && s2Start < s1End;
};

const getMyCourses = async (req, res, next) => {
  try {
    const enrollments = await Enrollment.find({ studentId: req.user._id })
      .populate({
        path: 'courseId',
        populate: [
          { path: 'subjectId', select: 'subjectCode subjectName' },
          { path: 'teacherId', select: 'userCode name' }
        ]
      })
      .sort({ enrolledAt: -1 });
    const coursesWithProgress = [];
    for (const e of enrollments) {
      if (!e.courseId) continue;
      const course = e.courseId;
      const assignments = await Assignment.find({ courseId: course._id }).select('_id maxScore');
      const assignmentIds = assignments.map(a => a._id);
      const submissions = await Submission.find({ assignmentId: { $in: assignmentIds }, studentId: req.user._id });
      let completedCount = 0;
      let totalCount = 0;
      for (const mat of course.materials) {
        totalCount++;
        if (e.completedMaterials.some(m => m.equals(mat._id))) completedCount++;
      }
      for (const assign of assignments) {
        totalCount++;
        const sub = submissions.find(s => s.assignmentId.equals(assign._id));
        if (sub && sub.grade !== null) completedCount++;
      }
      const progress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
      coursesWithProgress.push({
        ...course.toObject(),
        enrolledAt: e.enrolledAt,
        completedMaterials: e.completedMaterials,
        progress
      });
    }
    res.json({ success: true, message: 'Lấy danh sách lớp đã đăng ký thành công', data: coursesWithProgress });
  } catch (err) {
    next(err);
  }
};

const courseEnrollLocks = new Map();

const withCourseLock = async (courseId, fn) => {
  const key = String(courseId);
  const prev = courseEnrollLocks.get(key) || Promise.resolve();
  let release;
  const nextLock = new Promise((resolve) => {
    release = resolve;
  });
  const chained = prev.then(() => nextLock);
  courseEnrollLocks.set(key, chained);
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (courseEnrollLocks.get(key) === chained) {
      courseEnrollLocks.delete(key);
    }
  }
};

const enrollCourse = async (req, res, next) => {
  try {
    const { courseId } = req.body;
    if (!isValidObjectId(courseId)) {
      return res.status(400).json({ success: false, message: 'ID lớp học không hợp lệ' });
    }
    const result = await withCourseLock(courseId, async () => {
      const course = await Course.findById(courseId);
      if (!course) {
        return { status: 404, body: { success: false, message: 'Không tìm thấy lớp học' } };
      }
      if (!course.isActive) {
        return { status: 400, body: { success: false, message: 'Lớp học đã đóng, không thể đăng ký' } };
      }
      const existingEnrollment = await Enrollment.findOne({ studentId: req.user._id, courseId });
      if (existingEnrollment) {
        return { status: 400, body: { success: false, message: 'Bạn đã đăng ký lớp học này' } };
      }
      const myEnrollments = await Enrollment.find({ studentId: req.user._id }).populate('courseId', 'schedule');
      for (const e of myEnrollments) {
        if (e.courseId && hasScheduleConflict(e.courseId.schedule, course.schedule)) {
          return { status: 400, body: { success: false, message: 'Trùng lịch học với lớp đã đăng ký' } };
        }
      }
      const enrolledCount = await Enrollment.countDocuments({ courseId });
      if (enrolledCount >= course.maxStudents) {
        return { status: 400, body: { success: false, message: 'Lớp học đã đủ sĩ số' } };
      }
      const enrollment = new Enrollment({ studentId: req.user._id, courseId });
      try {
        await enrollment.save();
      } catch (err) {
        if (err.code === 11000) {
          return { status: 400, body: { success: false, message: 'Bạn đã đăng ký lớp học này' } };
        }
        throw err;
      }
      const postCount = await Enrollment.countDocuments({ courseId });
      if (postCount > course.maxStudents) {
        await Enrollment.findByIdAndDelete(enrollment._id);
        return { status: 400, body: { success: false, message: 'Lớp học đã đủ sĩ số' } };
      }
      await enrollment.populate({
        path: 'courseId',
        populate: [
          { path: 'subjectId', select: 'subjectCode subjectName' },
          { path: 'teacherId', select: 'userCode name' }
        ]
      });
      return { status: 201, body: { success: true, message: 'Đăng ký lớp học thành công', data: enrollment } };
    });
    res.status(result.status).json(result.body);
  } catch (err) {
    next(err);
  }
};

const toggleProgress = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const { materialId } = req.body;
    if (!isValidObjectId(courseId) || !isValidObjectId(materialId)) {
      return res.status(400).json({ success: false, message: 'ID không hợp lệ' });
    }
    const enrollment = await Enrollment.findOne({ studentId: req.user._id, courseId });
    if (!enrollment) {
      return res.status(403).json({ success: false, message: 'Bạn chưa đăng ký lớp học này' });
    }
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học' });
    }
    const material = course.materials.id(materialId);
    if (!material) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài liệu' });
    }
    const isCompleted = enrollment.completedMaterials.some(m => m.equals(materialId));
    if (isCompleted) {
      enrollment.completedMaterials.pull(materialId);
    } else {
      enrollment.completedMaterials.push(materialId);
    }
    await enrollment.save();
    res.json({ success: true, message: isCompleted ? 'Đã bỏ đánh dấu tài liệu' : 'Đã đánh dấu tài liệu hoàn thành', data: { completed: !isCompleted } });
  } catch (err) {
    next(err);
  }
};

const dropCourse = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    if (!isValidObjectId(courseId)) {
      return res.status(400).json({ success: false, message: 'ID lớp học không hợp lệ' });
    }
    const enrollment = await Enrollment.findOne({ studentId: req.user._id, courseId });
    if (!enrollment) {
      return res.status(404).json({ success: false, message: 'Bạn chưa đăng ký lớp học này' });
    }
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học' });
    }
    const hasGradedSubmissions = await Submission.findOne({
      studentId: req.user._id,
      assignmentId: { $in: await Assignment.find({ courseId }).distinct('_id') },
      grade: { $ne: null }
    });
    if (hasGradedSubmissions) {
      return res.status(400).json({ success: false, message: 'Không thể hủy đăng ký vì đã có bài tập được chấm điểm' });
    }
    await Enrollment.findByIdAndDelete(enrollment._id);
    res.json({ success: true, message: 'Hủy đăng ký lớp học thành công' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getMyCourses,
  enrollCourse,
  toggleProgress,
  dropCourse
};