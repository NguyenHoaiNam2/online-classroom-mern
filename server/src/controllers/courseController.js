const mongoose = require('mongoose');
const Course = require('../models/Course');
const Subject = require('../models/Subject');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Message = require('../models/Message');
const { resolveUploadPath, unlinkFileIfExists } = require('../utils/fileHelper');
const escapeRegex = require('../utils/escapeRegex');

const isValidObjectId = (id) =>
  Boolean(id) && mongoose.Types.ObjectId.isValid(id) && /^[0-9a-fA-F]{24}$/.test(String(id));

const getMyTeachingCourses = async (req, res, next) => {
  try {
    const courses = await Course.find({ teacherId: req.user._id })
      .populate('subjectId', 'subjectCode subjectName')
      .sort({ createdAt: -1 });
    res.json({ success: true, message: 'Lấy danh sách lớp dạy thành công', data: courses });
  } catch (err) {
    next(err);
  }
};

const createCourse = async (req, res, next) => {
  try {
    const { courseCode, subjectId, title, description, maxStudents, schedule, meetingUrl } = req.body;
    if (!courseCode || !subjectId || !title || !schedule) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc' });
    }
    if (!isValidObjectId(subjectId)) {
      return res.status(400).json({ success: false, message: 'Môn học không hợp lệ' });
    }
    const course = new Course({
      courseCode: courseCode.toUpperCase().trim(),
      subjectId,
      title: title.trim(),
      description: description?.trim() || '',
      teacherId: req.user._id,
      maxStudents: Number(maxStudents) || 54,
      schedule,
      meetingUrl: meetingUrl?.trim() || ''
    });
    await course.save();
    await course.populate('subjectId', 'subjectCode subjectName');
    res.status(201).json({ success: true, message: 'Tạo lớp học thành công', data: course });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ success: false, message: 'Mã lớp học đã tồn tại' });
    }
    next(err);
  }
};

const updateCourse = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'ID lớp học không hợp lệ' });
    }
    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học' });
    }
    if (!course.teacherId.equals(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền sửa lớp này' });
    }
    const { title, description, schedule, meetingUrl } = req.body;
    if (title !== undefined) course.title = title.trim();
    if (description !== undefined) course.description = description.trim();
    if (schedule !== undefined) course.schedule = schedule;
    if (meetingUrl !== undefined) course.meetingUrl = meetingUrl.trim();
    await course.save();
    await course.populate('subjectId', 'subjectCode subjectName');
    res.json({ success: true, message: 'Cập nhật lớp học thành công', data: course });
  } catch (err) {
    next(err);
  }
};

const toggleLive = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isLive } = req.body;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'ID lớp học không hợp lệ' });
    }
    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học' });
    }
    if (!course.teacherId.equals(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền thay đổi trạng thái lớp này' });
    }
    course.isLive = Boolean(isLive);
    await course.save();
    res.json({ success: true, message: course.isLive ? 'Đã bật lớp học trực tuyến' : 'Đã tắt lớp học trực tuyến', data: { isLive: course.isLive } });
  } catch (err) {
    next(err);
  }
};

const deleteCourse = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'ID lớp học không hợp lệ' });
    }
    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học' });
    }
    if (!course.teacherId.equals(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xóa lớp này' });
    }
    const enrollCount = await Enrollment.countDocuments({ courseId: id });
    if (enrollCount > 0) {
      return res.status(400).json({ success: false, message: 'Không thể xóa lớp đang có sinh viên' });
    }
    for (const mat of course.materials) {
      if (mat.type === 'pdf' && (mat.contentOrUrl || mat.fileName)) {
        await unlinkFileIfExists(mat.contentOrUrl || mat.fileName, 'materials');
      }
    }
    await Course.findByIdAndDelete(id);
    res.json({ success: true, message: 'Xóa lớp học thành công' });
  } catch (err) {
    next(err);
  }
};

const addMaterial = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      if (req.file) await unlinkFileIfExists(req.file.path, 'materials');
      return res.status(400).json({ success: false, message: 'ID lớp học không hợp lệ' });
    }
    const course = await Course.findById(id);
    if (!course) {
      if (req.file) await unlinkFileIfExists(req.file.path, 'materials');
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học' });
    }
    if (!course.teacherId.equals(req.user._id)) {
      if (req.file) await unlinkFileIfExists(req.file.path, 'materials');
      return res.status(403).json({ success: false, message: 'Bạn không có quyền thêm tài liệu vào lớp này' });
    }
    const { title, type, contentOrUrl } = req.body;
    if (!title?.trim() || (!req.file && (!type || !contentOrUrl?.trim()))) {
      if (req.file) await unlinkFileIfExists(req.file.path, 'materials');
      return res.status(400).json({ success: false, message: 'Thiếu thông tin tài liệu' });
    }
    const material = req.file
      ? {
          title: title.trim(),
          type: 'pdf',
          fileName: req.file.originalname,
          contentOrUrl: req.file.filename
        }
      : {
          title: title.trim(),
          type,
          contentOrUrl: contentOrUrl.trim()
        };
    course.materials.push(material);
    await course.save();
    const addedMaterial = course.materials[course.materials.length - 1];
    res.status(201).json({
      success: true,
      message: 'Thêm tài liệu thành công',
      data: {
        material: addedMaterial,
        materials: course.materials
      }
    });
  } catch (err) {
    if (req.file) await unlinkFileIfExists(req.file.path, 'materials');
    next(err);
  }
};

const deleteMaterial = async (req, res, next) => {
  try {
    const { id, matId } = req.params;
    if (!isValidObjectId(id) || !isValidObjectId(matId)) {
      return res.status(400).json({ success: false, message: 'ID không hợp lệ' });
    }
    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học' });
    }
    if (!course.teacherId.equals(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xóa tài liệu lớp này' });
    }
    const material = course.materials.id(matId);
    if (!material) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài liệu' });
    }
    if (material.type === 'pdf' && (material.contentOrUrl || material.fileName)) {
      await unlinkFileIfExists(material.contentOrUrl || material.fileName, 'materials');
    }
    await Enrollment.updateMany({ courseId: id }, { $pull: { completedMaterials: matId } });
    course.materials.pull(matId);
    await course.save();
    res.json({ success: true, message: 'Xóa tài liệu thành công' });
  } catch (err) {
    next(err);
  }
};

const addAnnouncement = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'ID lớp học không hợp lệ' });
    }
    if (!content?.trim()) {
      return res.status(400).json({ success: false, message: 'Nội dung thông báo không được rỗng' });
    }
    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học' });
    }
    if (!course.teacherId.equals(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền đăng thông báo lớp này' });
    }
    course.announcements.push({ content: content.trim() });
    await course.save();
    res.status(201).json({ success: true, message: 'Đăng thông báo thành công', data: course.announcements[course.announcements.length - 1] });
  } catch (err) {
    next(err);
  }
};

const getStudents = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'ID lớp học không hợp lệ' });
    }
    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học' });
    }
    const isTeacher = course.teacherId.equals(req.user._id);
    const isAdmin = req.user.role === 'admin';
    if (!isTeacher && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xem danh sách sinh viên' });
    }
    const enrollments = await Enrollment.find({ courseId: id }).populate('studentId', 'userCode name email');
    const assignments = await Assignment.find({ courseId: id }).select('_id maxScore');
    const assignmentIds = assignments.map(a => a._id.toString());
    const submissions = await Submission.find({ assignmentId: { $in: assignmentIds } }).select('assignmentId studentId grade');
    const submissionMap = new Map();
    for (const sub of submissions) {
      const key = `${sub.assignmentId}_${sub.studentId}`;
      if (!submissionMap.has(key) || (sub.grade !== null && sub.grade > (submissionMap.get(key).grade || -1))) {
        submissionMap.set(key, sub);
      }
    }
    const students = enrollments.map(e => {
      const studentId = e.studentId._id.toString();
      let completedCount = 0;
      let totalCount = 0;
      for (const mat of course.materials) {
        totalCount++;
        if (e.completedMaterials.some(m => m.equals(mat._id))) completedCount++;
      }
      for (const assign of assignments) {
        totalCount++;
        const sub = submissionMap.get(`${assign._id}_${studentId}`);
        if (sub && sub.grade !== null) completedCount++;
      }
      const progress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
      return {
        _id: e.studentId._id,
        userCode: e.studentId.userCode,
        name: e.studentId.name,
        email: e.studentId.email,
        enrolledAt: e.enrolledAt,
        completedMaterials: e.completedMaterials,
        progress
      };
    });
    res.json({ success: true, message: 'Lấy danh sách sinh viên thành công', data: students });
  } catch (err) {
    next(err);
  }
};

const getCourseDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'ID lớp học không hợp lệ' });
    }
    const course = await Course.findById(id).populate('subjectId', 'subjectCode subjectName').populate('teacherId', 'userCode name');
    if (!course) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học' });
    }
    const isTeacher = course.teacherId._id.equals(req.user._id);
    const isAdmin = req.user.role === 'admin';
    let enrollment = null;
    if (!isTeacher && !isAdmin) {
      enrollment = await Enrollment.findOne({ studentId: req.user._id, courseId: id });
      if (!enrollment) {
        return res.status(403).json({ success: false, message: 'Bạn chưa đăng ký lớp học này' });
      }
    }
    const assignments = await Assignment.find({ courseId: id }).sort({ createdAt: -1 });
    let mySubmission = null;
    const submittedIds = new Set();
    if (req.user.role === 'student' && enrollment) {
      const submissionIds = assignments.map(a => a._id);
      const submissions = await Submission.find({ assignmentId: { $in: submissionIds }, studentId: req.user._id });
      mySubmission = {};
      for (const sub of submissions) {
        const key = sub.assignmentId.toString();
        submittedIds.add(key);
        mySubmission[key] = {
          _id: sub._id,
          grade: sub.grade,
          answers: sub.answers,
          feedback: sub.feedback,
          fileUrl: sub.fileUrl,
          fileName: sub.fileName,
          textContent: sub.textContent,
          submittedAt: sub.submittedAt,
          isLate: sub.isLate
        };
      }
    }
    const assignmentsData = assignments.map(a => {
      const obj = a.toObject();
      if (obj.type === 'quiz' && !isTeacher && !isAdmin && !submittedIds.has(obj._id.toString())) {
        obj.questions = obj.questions?.map(q => {
          const { correctIndex, ...rest } = q;
          return rest;
        });
      }
      if (mySubmission) {
        obj.mySubmission = mySubmission[obj._id.toString()] || null;
      }
      return obj;
    });
    const data = {
      ...course.toObject(),
      assignments: assignmentsData,
      myEnrollment: enrollment ? { completedMaterials: enrollment.completedMaterials } : null,
      mySubmission
    };
    res.json({ success: true, message: 'Lấy chi tiết lớp học thành công', data });
  } catch (err) {
    next(err);
  }
};

const getCourses = async (req, res, next) => {
  try {
    const { search, onlyAvailable } = req.query;
    let query = { isActive: true };
    if (search) {
      const escaped = escapeRegex(search);
      query.$or = [
        { courseCode: { $regex: escaped, $options: 'i' } },
        { title: { $regex: escaped, $options: 'i' } }
      ];
    }
    const courses = await Course.find(query).populate('subjectId', 'subjectCode subjectName').populate('teacherId', 'userCode name').sort({ createdAt: -1 });
    const courseIds = courses.map(c => c._id);
    const enrollCounts = await Enrollment.aggregate([
      { $match: { courseId: { $in: courseIds } } },
      { $group: { _id: '$courseId', count: { $sum: 1 } } }
    ]);
    const countMap = new Map(enrollCounts.map(ec => [ec._id.toString(), ec.count]));
    let myEnrollments = new Set();
    if (req.user.role === 'student') {
      const enrollments = await Enrollment.find({ studentId: req.user._id }).select('courseId');
      myEnrollments = new Set(enrollments.map(e => e.courseId.toString()));
    }
    let data = courses.map(c => {
      const enrolledCount = countMap.get(c._id.toString()) || 0;
      return {
        ...c.toObject(),
        enrolledCount,
        isEnrolled: myEnrollments.has(c._id.toString()),
        isTeacher: c.teacherId._id.equals(req.user._id)
      };
    });
    if (onlyAvailable === 'true' && req.user.role === 'student') {
      data = data.filter(c => !myEnrollments.has(c._id.toString()) && c.isActive && c.enrolledCount < c.maxStudents);
    }
    res.json({ success: true, message: 'Lấy danh sách lớp học thành công', data });
  } catch (err) {
    next(err);
  }
};

const downloadMaterial = async (req, res, next) => {
  try {
    const { id, matId } = req.params;
    if (!isValidObjectId(id) || !isValidObjectId(matId)) {
      return res.status(400).json({ success: false, message: 'ID không hợp lệ' });
    }
    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học' });
    }
    const isTeacher = course.teacherId.equals(req.user._id);
    const isAdmin = req.user.role === 'admin';
    let enrollment = null;
    if (!isTeacher && !isAdmin) {
      enrollment = await Enrollment.findOne({ studentId: req.user._id, courseId: id });
      if (!enrollment) {
        return res.status(403).json({ success: false, message: 'Bạn chưa đăng ký lớp học này' });
      }
    }
    const material = course.materials.id(matId);
    if (!material) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài liệu' });
    }
    const storedFile = material.contentOrUrl || material.fileName;
    if (material.type !== 'pdf' || !storedFile) {
      return res.status(400).json({ success: false, message: 'Tài liệu không phải file PDF hoặc không có file đính kèm' });
    }
    const filePath = resolveUploadPath('materials', storedFile);
    if (!filePath) {
      return res.status(404).json({ success: false, message: 'File không tồn tại trên server' });
    }
    const originalName = material.title || 'material';
    const encodedName = encodeURIComponent(originalName);
    res.setHeader('Content-Disposition', `attachment; filename="${encodedName}.pdf"; filename*=UTF-8''${encodedName}.pdf`);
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

const getCourseMessages = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'ID lớp học không hợp lệ' });
    }
    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học' });
    }
    const isTeacher = course.teacherId.equals(req.user._id);
    const isAdmin = req.user.role === 'admin';
    if (!isTeacher && !isAdmin) {
      const enrollment = await Enrollment.findOne({ studentId: req.user._id, courseId: id });
      if (!enrollment) {
        return res.status(403).json({ success: false, message: 'Bạn chưa đăng ký lớp học này' });
      }
    }
    const messages = await Message.find({ courseId: id })
      .populate('senderId', 'userCode name role')
      .sort({ createdAt: 1 })
      .limit(500);
    res.json({ success: true, message: 'Lấy lịch sử chat thành công', data: messages });
  } catch (err) {
    next(err);
  }
};

const getSubjectsForTeacher = async (req, res, next) => {
  try {
    const subjects = await Subject.find().sort({ subjectCode: 1 }).lean();
    res.json({ success: true, message: 'Lấy danh sách môn học thành công', data: subjects });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSubjectsForTeacher,
  getMyTeachingCourses,
  createCourse,
  updateCourse,
  toggleLive,
  deleteCourse,
  addMaterial,
  deleteMaterial,
  addAnnouncement,
  getStudents,
  getCourseDetail,
  getCourses,
  downloadMaterial,
  getCourseMessages
};