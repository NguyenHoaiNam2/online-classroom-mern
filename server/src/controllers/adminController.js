const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');
const Subject = require('../models/Subject');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Message = require('../models/Message');
const escapeRegex = require('../utils/escapeRegex');
const { unlinkFileIfExists } = require('../utils/fileHelper');

const ALLOWED_SESSIONS = ['Sáng', 'Chiều', 'Tối'];

const isValidObjectId = (id) =>
  Boolean(id) && mongoose.Types.ObjectId.isValid(id) && /^[0-9a-fA-F]{24}$/.test(String(id));

const parseStrictPositiveInt = (val) => {
  if (typeof val === 'boolean' || val === null || val === undefined || typeof val === 'object') {
    return null;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed || !/^\d+$/.test(trimmed)) {
      return null;
    }
    const num = Number(trimmed);
    return Number.isSafeInteger(num) && num >= 1 ? num : null;
  }
  if (typeof val === 'number') {
    return Number.isInteger(val) && Number.isSafeInteger(val) && val >= 1 ? val : null;
  }
  return null;
};

const parseTimeToMinutes = (timeStr) => {
  if (typeof timeStr !== 'string') return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
};

const validateSchedule = (schedule) => {
  if (!schedule || typeof schedule !== 'object' || Array.isArray(schedule)) {
    return { valid: false, message: 'Lịch học không hợp lệ' };
  }

  const dayOfWeek = parseStrictPositiveInt(schedule.dayOfWeek);
  if (dayOfWeek === null || dayOfWeek < 2 || dayOfWeek > 8) {
    return { valid: false, message: 'Thứ trong tuần phải là số nguyên từ 2 đến 8' };
  }

  if (typeof schedule.session !== 'string' || !ALLOWED_SESSIONS.includes(schedule.session)) {
    return { valid: false, message: 'Buổi học phải là Sáng, Chiều hoặc Tối' };
  }

  const startMins = parseTimeToMinutes(schedule.startTime);
  const endMins = parseTimeToMinutes(schedule.endTime);
  if (startMins === null || endMins === null) {
    return { valid: false, message: 'Giờ bắt đầu và kết thúc phải có định dạng HH:MM' };
  }
  if (startMins >= endMins) {
    return { valid: false, message: 'Giờ bắt đầu phải nhỏ hơn giờ kết thúc' };
  }

  let periods = 3;
  if (schedule.periods !== undefined) {
    const parsedPeriods = parseStrictPositiveInt(schedule.periods);
    if (parsedPeriods === null) {
      return { valid: false, message: 'Số tiết học phải là số nguyên lớn hơn hoặc bằng 1' };
    }
    periods = parsedPeriods;
  }

  const room =
    typeof schedule.room === 'string' && schedule.room.trim()
      ? schedule.room.trim()
      : 'Phòng Online';

  return {
    valid: true,
    value: {
      dayOfWeek,
      session: schedule.session,
      periods,
      startTime: schedule.startTime.trim(),
      endTime: schedule.endTime.trim(),
      room
    }
  };
};

const hasScheduleConflict = (schedA, schedB) => {
  if (!schedA || !schedB) return false;
  if (Number(schedA.dayOfWeek) !== Number(schedB.dayOfWeek)) return false;

  const startA = parseTimeToMinutes(schedA.startTime);
  const endA = parseTimeToMinutes(schedA.endTime);
  const startB = parseTimeToMinutes(schedB.startTime);
  const endB = parseTimeToMinutes(schedB.endTime);

  if (startA !== null && endA !== null && startB !== null && endB !== null) {
    return startA < endB && startB < endA;
  }

  return schedA.session === schedB.session;
};

// 1. GET /api/admin/dashboard
const getDashboard = async (req, res, next) => {
  try {
    const [totalStudents, totalTeachers, activeCourseDocs] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'teacher' }),
      Course.find({ isActive: true })
        .populate('subjectId', 'subjectCode subjectName credits')
        .populate('teacherId', 'name userCode email')
        .sort({ createdAt: -1 })
        .lean()
    ]);

    const activeCourses = activeCourseDocs.length;
    const activeIds = activeCourseDocs.map((c) => c._id);

    const countAgg = activeIds.length
      ? await Enrollment.aggregate([
          { $match: { courseId: { $in: activeIds } } },
          { $group: { _id: '$courseId', count: { $sum: 1 } } }
        ])
      : [];

    const countMap = new Map(countAgg.map((item) => [String(item._id), item.count]));

    const underEnrolledCourses = activeCourseDocs
      .map((course) => ({
        ...course,
        enrollmentCount: countMap.get(String(course._id)) || 0
      }))
      .filter((course) => course.enrollmentCount < course.minStudents);

    return res.status(200).json({
      success: true,
      data: {
        kpis: {
          totalStudents,
          totalTeachers,
          activeCourses,
          underEnrolledCourses: underEnrolledCourses.length
        },
        totalStudents,
        totalTeachers,
        activeCourses,
        underEnrolled: underEnrolledCourses.length,
        urgentCourses: underEnrolledCourses
      }
    });
  } catch (err) {
    return next(err);
  }
};

// 2. GET /api/admin/users
const getUsers = async (req, res, next) => {
  try {
    const { role, search, isLocked } = req.query;
    const filter = {};

    if (typeof role === 'string' && role.trim()) {
      const normalizedRole = role.trim();
      if (!['admin', 'teacher', 'student'].includes(normalizedRole)) {
        return res.status(400).json({
          success: false,
          message: 'Bộ lọc vai trò không hợp lệ'
        });
      }
      filter.role = normalizedRole;
    }

    if (isLocked !== undefined && isLocked !== '') {
      if (isLocked === 'true') {
        filter.isLocked = true;
      } else if (isLocked === 'false') {
        filter.isLocked = false;
      } else {
        return res.status(400).json({
          success: false,
          message: 'Bộ lọc trạng thái khóa không hợp lệ'
        });
      }
    }

    if (typeof search === 'string' && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { userCode: regex }];
    }

    const users = await User.find(filter).select('-password').sort({ createdAt: -1 }).lean();

    return res.status(200).json({
      success: true,
      data: users
    });
  } catch (err) {
    return next(err);
  }
};

// 3. POST /api/admin/users
const createUser = async (req, res, next) => {
  try {
    const { userCode, name, email, password, role } = req.body || {};

    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập họ tên người dùng'
      });
    }

    if (typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập email'
      });
    }

    const trimmedEmail = email.trim().toLowerCase();
    if (trimmedEmail.length > 254 || !/^[^\s@]+@(?:[^\s@.]+\.)+[^\s@.]+$/.test(trimmedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Định dạng email không hợp lệ'
      });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu phải có ít nhất 6 ký tự'
      });
    }

    if (!['teacher', 'student'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Vai trò không hợp lệ (chỉ được tạo tài khoản teacher hoặc student)'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userPayload = {
      name: name.trim(),
      email: trimmedEmail,
      password: hashedPassword,
      role
    };

    if (typeof userCode === 'string' && userCode.trim()) {
      userPayload.userCode = userCode.trim();
    }

    const created = await User.create(userPayload);
    const safeUser = created.toObject();
    delete safeUser.password;

    return res.status(201).json({
      success: true,
      message: 'Tạo tài khoản thành công',
      data: safeUser
    });
  } catch (err) {
    return next(err);
  }
};

// 4. PUT /api/admin/users/:id
const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID người dùng không hợp lệ'
      });
    }

    const { userCode, name, role } = req.body || {};
    const existingUser = await User.findById(id);
    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    const updateSet = {};
    const updateUnset = {};
    let shouldBumpTokenVersion = false;

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Họ tên không được để trống'
        });
      }
      updateSet.name = name.trim();
    }

    if (role !== undefined) {
      if (existingUser.role === 'admin') {
        if (role !== 'admin') {
          return res.status(400).json({
            success: false,
            message: 'Không thể thay đổi vai trò của tài khoản quản trị'
          });
        }
        updateSet.role = 'admin';
      } else {
        if (String(id).trim().toLowerCase() === req.user._id.toString() && role !== existingUser.role) {
          return res.status(400).json({
            success: false,
            message: 'Không thể thay đổi vai trò của chính mình'
          });
        }
        if (!['teacher', 'student'].includes(role)) {
          return res.status(400).json({
            success: false,
            message: 'Vai trò không hợp lệ (chỉ chấp nhận teacher hoặc student)'
          });
        }
        if (role !== existingUser.role) {
          shouldBumpTokenVersion = true;
        }
        updateSet.role = role;
      }
    }

    if (userCode !== undefined) {
      if (typeof userCode !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Mã người dùng không hợp lệ'
        });
      }
      const trimmedCode = userCode.trim();
      if (trimmedCode === '') {
        updateUnset.userCode = 1;
      } else {
        updateSet.userCode = trimmedCode;
      }
    }

    const updateQuery = {};
    if (Object.keys(updateSet).length > 0) updateQuery.$set = updateSet;
    if (Object.keys(updateUnset).length > 0) updateQuery.$unset = updateUnset;
    if (shouldBumpTokenVersion) updateQuery.$inc = { tokenVersion: 1 };

    if (Object.keys(updateQuery).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Không có thông tin hợp lệ để cập nhật'
      });
    }

    const updatedUser = await User.findByIdAndUpdate(id, updateQuery, {
      new: true,
      runValidators: true
    }).select('-password');

    return res.status(200).json({
      success: true,
      message: 'Cập nhật thông tin người dùng thành công',
      data: updatedUser
    });
  } catch (err) {
    return next(err);
  }
};

// 5. PATCH /api/admin/users/:id/reset-password
const resetUserPassword = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID người dùng không hợp lệ'
      });
    }

    const { newPassword } = req.body || {};
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu mới phải có ít nhất 6 ký tự'
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Đặt lại mật khẩu thành công',
      data: {
        _id: user._id,
        tokenVersion: user.tokenVersion
      }
    });
  } catch (err) {
    return next(err);
  }
};

// 6. PATCH /api/admin/users/:id/lock
const toggleUserLock = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID người dùng không hợp lệ'
      });
    }

    if (String(id).trim().toLowerCase() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Không thể tự khóa tài khoản của chính mình'
      });
    }

    const { isLocked } = req.body || {};
    if (typeof isLocked !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'Trạng thái isLocked phải là giá trị boolean'
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      id,
      { $set: { isLocked }, $inc: { tokenVersion: 1 } },
      { new: true }
    ).select('-password');

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    return res.status(200).json({
      success: true,
      message: isLocked ? 'Đã khóa tài khoản người dùng' : 'Đã mở khóa tài khoản người dùng',
      data: updatedUser
    });
  } catch (err) {
    return next(err);
  }
};

// 7. GET /api/admin/subjects
const getSubjects = async (req, res, next) => {
  try {
    const [subjects, courseCounts] = await Promise.all([
      Subject.find().sort({ subjectCode: 1 }).lean(),
      Course.aggregate([{ $group: { _id: '$subjectId', count: { $sum: 1 } } }])
    ]);

    const countMap = new Map(courseCounts.map((item) => [String(item._id), item.count]));
    const data = subjects.map((subject) => ({
      ...subject,
      courseCount: countMap.get(String(subject._id)) || 0
    }));

    return res.status(200).json({
      success: true,
      data
    });
  } catch (err) {
    return next(err);
  }
};

// 8. POST /api/admin/subjects
const createSubject = async (req, res, next) => {
  try {
    const { subjectCode, subjectName, credits } = req.body || {};

    if (typeof subjectCode !== 'string' || !subjectCode.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập mã môn học'
      });
    }

    if (typeof subjectName !== 'string' || !subjectName.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập tên môn học'
      });
    }

    let parsedCredits = 3;
    if (credits !== undefined) {
      parsedCredits = parseStrictPositiveInt(credits);
      if (parsedCredits === null) {
        return res.status(400).json({
          success: false,
          message: 'Số tín chỉ phải là số nguyên lớn hơn hoặc bằng 1'
        });
      }
    }

    const subject = await Subject.create({
      subjectCode: subjectCode.trim().toUpperCase(),
      subjectName: subjectName.trim(),
      credits: parsedCredits
    });

    return res.status(201).json({
      success: true,
      message: 'Tạo môn học thành công',
      data: subject
    });
  } catch (err) {
    return next(err);
  }
};

// 9. PUT /api/admin/subjects/:id
const updateSubject = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID môn học không hợp lệ'
      });
    }

    const { subjectCode, subjectName, credits } = req.body || {};
    const updateData = {};

    if (subjectCode !== undefined) {
      if (typeof subjectCode !== 'string' || !subjectCode.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Mã môn học không được để trống'
        });
      }
      updateData.subjectCode = subjectCode.trim().toUpperCase();
    }

    if (subjectName !== undefined) {
      if (typeof subjectName !== 'string' || !subjectName.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Tên môn học không được để trống'
        });
      }
      updateData.subjectName = subjectName.trim();
    }

    if (credits !== undefined) {
      const parsedCredits = parseStrictPositiveInt(credits);
      if (parsedCredits === null) {
        return res.status(400).json({
          success: false,
          message: 'Số tín chỉ phải là số nguyên lớn hơn hoặc bằng 1'
        });
      }
      updateData.credits = parsedCredits;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Không có thông tin hợp lệ để cập nhật'
      });
    }

    const subject = await Subject.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy môn học'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Cập nhật môn học thành công',
      data: subject
    });
  } catch (err) {
    return next(err);
  }
};

// 10. DELETE /api/admin/subjects/:id
const deleteSubject = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID môn học không hợp lệ'
      });
    }

    const subject = await Subject.findById(id);
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy môn học'
      });
    }

    const courseCount = await Course.countDocuments({ subjectId: id });
    if (courseCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'Không thể xóa môn học vì đang có lớp học phần thuộc môn này'
      });
    }

    await Subject.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'Xóa môn học thành công',
      data: null
    });
  } catch (err) {
    return next(err);
  }
};

// 11. GET /api/admin/courses
const getCourses = async (req, res, next) => {
  try {
    const { search, isActive, underEnrolled } = req.query;
    const filter = {};

    if (isActive !== undefined && isActive !== '') {
      if (isActive === 'true') {
        filter.isActive = true;
      } else if (isActive === 'false') {
        filter.isActive = false;
      } else {
        return res.status(400).json({
          success: false,
          message: 'Bộ lọc trạng thái lớp học không hợp lệ'
        });
      }
    }

    if (typeof search === 'string' && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      const matchingSubjects = await Subject.find({
        $or: [{ subjectCode: regex }, { subjectName: regex }]
      })
        .select('_id')
        .lean();

      const subjectIds = matchingSubjects.map((s) => s._id);
      filter.$or = [{ courseCode: regex }, { title: regex }];
      if (subjectIds.length > 0) {
        filter.$or.push({ subjectId: { $in: subjectIds } });
      }
    }

    const courses = await Course.find(filter)
      .populate('subjectId', 'subjectCode subjectName credits')
      .populate('teacherId', 'name userCode email')
      .sort({ createdAt: -1 })
      .lean();

    const courseIds = courses.map((c) => c._id);
    const enrollmentCounts = courseIds.length
      ? await Enrollment.aggregate([
          { $match: { courseId: { $in: courseIds } } },
          { $group: { _id: '$courseId', count: { $sum: 1 } } }
        ])
      : [];

    const countMap = new Map(enrollmentCounts.map((item) => [String(item._id), item.count]));

    let data = courses.map((course) => ({
      ...course,
      enrollmentCount: countMap.get(String(course._id)) || 0
    }));

    if (underEnrolled === 'true') {
      data = data.filter((course) => course.enrollmentCount < course.minStudents);
    }

    return res.status(200).json({
      success: true,
      data
    });
  } catch (err) {
    return next(err);
  }
};

// 12. POST /api/admin/courses
const createCourse = async (req, res, next) => {
  try {
    const {
      courseCode,
      subjectId,
      title,
      description,
      teacherId,
      maxStudents,
      minStudents,
      schedule,
      meetingUrl
    } = req.body || {};

    if (typeof courseCode !== 'string' || !courseCode.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập mã lớp học phần'
      });
    }

    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập tên lớp học phần'
      });
    }

    if (!isValidObjectId(subjectId)) {
      return res.status(400).json({
        success: false,
        message: 'ID môn học không hợp lệ'
      });
    }

    if (!isValidObjectId(teacherId)) {
      return res.status(400).json({
        success: false,
        message: 'ID giảng viên không hợp lệ'
      });
    }

    const scheduleCheck = validateSchedule(schedule);
    if (!scheduleCheck.valid) {
      return res.status(400).json({
        success: false,
        message: scheduleCheck.message
      });
    }

    let effectiveMaxStudents = 54;
    if (maxStudents !== undefined) {
      const parsedMax = parseStrictPositiveInt(maxStudents);
      if (parsedMax === null) {
        return res.status(400).json({
          success: false,
          message: 'Sĩ số tối đa phải là số nguyên lớn hơn hoặc bằng 1'
        });
      }
      effectiveMaxStudents = parsedMax;
    }

    let effectiveMinStudents = Math.min(20, effectiveMaxStudents);
    if (minStudents !== undefined) {
      const parsedMin = parseStrictPositiveInt(minStudents);
      if (parsedMin === null) {
        return res.status(400).json({
          success: false,
          message: 'Sĩ số tối thiểu phải là số nguyên lớn hơn hoặc bằng 1'
        });
      }
      if (parsedMin > effectiveMaxStudents) {
        return res.status(400).json({
          success: false,
          message: 'Sĩ số tối thiểu không được vượt quá sĩ số tối đa'
        });
      }
      effectiveMinStudents = parsedMin;
    }

    const [subject, teacher] = await Promise.all([
      Subject.findById(subjectId),
      User.findById(teacherId)
    ]);

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy môn học'
      });
    }

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy giảng viên'
      });
    }

    if (teacher.role !== 'teacher') {
      return res.status(400).json({
        success: false,
        message: 'Người dùng được chỉ định không phải là giảng viên'
      });
    }

    if (teacher.isLocked === true) {
      return res.status(400).json({
        success: false,
        message: 'Tài khoản giảng viên đang bị khóa'
      });
    }

    const created = await Course.create({
      courseCode: courseCode.trim().toUpperCase(),
      subjectId,
      title: title.trim(),
      description: typeof description === 'string' ? description.trim() : '',
      teacherId,
      maxStudents: effectiveMaxStudents,
      minStudents: effectiveMinStudents,
      schedule: scheduleCheck.value,
      meetingUrl: typeof meetingUrl === 'string' ? meetingUrl.trim() : ''
    });

    const populatedCourse = await Course.findById(created._id)
      .populate('subjectId', 'subjectCode subjectName credits')
      .populate('teacherId', 'name userCode email')
      .lean();

    return res.status(201).json({
      success: true,
      message: 'Tạo lớp học phần thành công',
      data: {
        ...populatedCourse,
        enrollmentCount: 0
      }
    });
  } catch (err) {
    return next(err);
  }
};

// 13. PATCH /api/admin/courses/:id
const updateCourse = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID lớp học phần không hợp lệ'
      });
    }

    return await withCourseTransferLocks([id], async () => {
      const course = await Course.findById(id);
      if (!course) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy lớp học phần'
        });
      }

      const {
        title,
        description,
        teacherId,
        maxStudents,
        minStudents,
        isActive,
        schedule,
        meetingUrl
      } = req.body || {};

      const currentEnrolled = await Enrollment.countDocuments({ courseId: course._id });

      if (title !== undefined) {
        if (typeof title !== 'string' || !title.trim()) {
          return res.status(400).json({
            success: false,
            message: 'Tên lớp học phần không được để trống'
          });
        }
        course.title = title.trim();
      }

      if (description !== undefined) {
        if (typeof description !== 'string') {
          return res.status(400).json({
            success: false,
            message: 'Mô tả lớp học không hợp lệ'
          });
        }
        course.description = description.trim();
      }

      if (meetingUrl !== undefined) {
        if (typeof meetingUrl !== 'string') {
          return res.status(400).json({
            success: false,
            message: 'Đường dẫn phòng học không hợp lệ'
          });
        }
        course.meetingUrl = meetingUrl.trim();
      }

      if (isActive !== undefined) {
        if (typeof isActive !== 'boolean') {
          return res.status(400).json({
            success: false,
            message: 'Trạng thái isActive phải là giá trị boolean'
          });
        }
        course.isActive = isActive;
      }

      if (teacherId !== undefined) {
        if (!isValidObjectId(teacherId)) {
          return res.status(400).json({
            success: false,
            message: 'ID giảng viên không hợp lệ'
          });
        }
        const teacher = await User.findById(teacherId);
        if (!teacher) {
          return res.status(404).json({
            success: false,
            message: 'Không tìm thấy giảng viên'
          });
        }
        if (teacher.role !== 'teacher') {
          return res.status(400).json({
            success: false,
            message: 'Người dùng được chỉ định không phải là giảng viên'
          });
        }
        if (teacher.isLocked === true) {
          return res.status(400).json({
            success: false,
            message: 'Tài khoản giảng viên đang bị khóa'
          });
        }
        course.teacherId = teacherId;
      }

      let nextMaxStudents = course.maxStudents;
      if (maxStudents !== undefined) {
        const parsedMax = parseStrictPositiveInt(maxStudents);
        if (parsedMax === null) {
          return res.status(400).json({
            success: false,
            message: 'Sĩ số tối đa phải là số nguyên lớn hơn hoặc bằng 1'
          });
        }
        if (parsedMax < currentEnrolled) {
          return res.status(400).json({
            success: false,
            message: `Sĩ số tối đa không thể nhỏ hơn số sinh viên đã đăng ký hiện tại (${currentEnrolled})`
          });
        }
        nextMaxStudents = parsedMax;
        course.maxStudents = parsedMax;
      }

      if (minStudents !== undefined) {
        const parsedMin = parseStrictPositiveInt(minStudents);
        if (parsedMin === null) {
          return res.status(400).json({
            success: false,
            message: 'Sĩ số tối thiểu phải là số nguyên lớn hơn hoặc bằng 1'
          });
        }
        if (parsedMin > nextMaxStudents) {
          return res.status(400).json({
            success: false,
            message: 'Sĩ số tối thiểu không được vượt quá sĩ số tối đa'
          });
        }
        course.minStudents = parsedMin;
      } else if (course.minStudents > nextMaxStudents) {
        course.minStudents = nextMaxStudents;
      }

      if (schedule !== undefined) {
        const scheduleCheck = validateSchedule(schedule);
        if (!scheduleCheck.valid) {
          return res.status(400).json({
            success: false,
            message: scheduleCheck.message
          });
        }
        course.schedule = scheduleCheck.value;
      }

      await course.save();

      const populatedCourse = await Course.findById(course._id)
        .populate('subjectId', 'subjectCode subjectName credits')
        .populate('teacherId', 'name userCode email')
        .lean();

      return res.status(200).json({
        success: true,
        message: 'Cập nhật lớp học phần thành công',
        data: {
          ...populatedCourse,
          enrollmentCount: currentEnrolled
        }
      });
    });
  } catch (err) {
    return next(err);
  }
};

const courseTransferLocks = new Map();

const withCourseTransferLocks = async (courseIds, fn) => {
  const keys = [...new Set(courseIds.map((id) => String(id).trim().toLowerCase()))].sort();
  const acquired = [];

  try {
    for (const key of keys) {
      const previous = courseTransferLocks.get(key) || Promise.resolve();
      let release;
      const current = new Promise((resolve) => {
        release = resolve;
      });
      const chained = previous.then(
        () => current,
        () => current
      );
      courseTransferLocks.set(key, chained);
      acquired.push({ key, release, chained });
      await previous;
    }

    return await fn();
  } finally {
    for (let i = acquired.length - 1; i >= 0; i -= 1) {
      const { key, release, chained } = acquired[i];
      release();
      if (courseTransferLocks.get(key) === chained) {
        courseTransferLocks.delete(key);
      }
    }
  }
};

// 14. POST /api/admin/courses/:fromId/transfer
const transferStudents = async (req, res, next) => {
  try {
    const { fromId } = req.params;
    const { targetCourseId, studentIds } = req.body || {};

    if (!isValidObjectId(fromId)) {
      return res.status(400).json({
        success: false,
        message: 'ID lớp nguồn không hợp lệ'
      });
    }

    if (!isValidObjectId(targetCourseId)) {
      return res.status(400).json({
        success: false,
        message: 'ID lớp đích không hợp lệ'
      });
    }

    if (String(fromId).trim().toLowerCase() === String(targetCourseId).trim().toLowerCase()) {
      return res.status(400).json({
        success: false,
        message: 'Lớp nguồn và lớp đích không được trùng nhau'
      });
    }

    if (!Array.isArray(studentIds) || studentIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Danh sách sinh viên cần chuyển không được để trống'
      });
    }

    for (const sid of studentIds) {
      if (!isValidObjectId(sid)) {
        return res.status(400).json({
          success: false,
          message: 'Danh sách chứa ID sinh viên không hợp lệ'
        });
      }
    }

    const uniqueStudentIds = [...new Set(studentIds.map((sid) => String(sid).trim().toLowerCase()))];

    return await withCourseTransferLocks([fromId, targetCourseId], async () => {
      const [fromCourse, targetCourse] = await Promise.all([
        Course.findById(fromId),
        Course.findById(targetCourseId)
      ]);

      if (!fromCourse || !targetCourse) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy lớp nguồn hoặc lớp đích'
        });
      }

      if (fromCourse.isActive !== true) {
        return res.status(400).json({
          success: false,
          message: 'Lớp nguồn đã đóng, không thể chuyển sinh viên'
        });
      }

      if (targetCourse.isActive !== true) {
        return res.status(400).json({
          success: false,
          message: 'Lớp đích phải đang mở (isActive) để tiếp nhận sinh viên'
        });
      }

      if (String(fromCourse.subjectId) !== String(targetCourse.subjectId)) {
        return res.status(400).json({
          success: false,
          message: 'Chỉ được gom lớp giữa các lớp học phần thuộc cùng một môn học'
        });
      }

      const sourceEnrollments = await Enrollment.find({
        courseId: fromCourse._id,
        studentId: { $in: uniqueStudentIds }
      }).lean();

      if (sourceEnrollments.length !== uniqueStudentIds.length) {
        return res.status(400).json({
          success: false,
          message: 'Có sinh viên không nằm trong danh sách đăng ký của lớp nguồn'
        });
      }

      const alreadyInTargetCount = await Enrollment.countDocuments({
        courseId: targetCourse._id,
        studentId: { $in: uniqueStudentIds }
      });

      const isCheckOnly = req.body?.checkOnly === true || req.body?.dryRun === true;

      if (alreadyInTargetCount > 0) {
        if (isCheckOnly) {
          return res.status(200).json({
            success: true,
            message: 'Cảnh báo: Có sinh viên đã đăng ký sẵn trong lớp đích',
            data: { valid: false, conflicts: [{ reason: 'Có sinh viên đã đăng ký sẵn trong lớp đích' }] }
          });
        }
        return res.status(400).json({
          success: false,
          message: 'Có sinh viên đã đăng ký sẵn trong lớp đích'
        });
      }

      const currentTargetEnrolled = await Enrollment.countDocuments({
        courseId: targetCourse._id
      });

      if (currentTargetEnrolled + uniqueStudentIds.length > targetCourse.maxStudents) {
        if (isCheckOnly) {
          return res.status(200).json({
            success: true,
            message: 'Cảnh báo: Lớp đích không đủ chỗ trống để tiếp nhận số lượng sinh viên này',
            data: { valid: false, conflicts: [{ reason: 'Lớp đích không đủ chỗ trống' }] }
          });
        }
        return res.status(400).json({
          success: false,
          message: 'Lớp đích không đủ chỗ trống để tiếp nhận số lượng sinh viên này'
        });
      }

      const otherEnrollments = await Enrollment.find({
        studentId: { $in: uniqueStudentIds },
        courseId: { $ne: fromCourse._id }
      })
        .populate('courseId', 'courseCode title isActive schedule')
        .lean();

      for (const enr of otherEnrollments) {
        const otherCourse = enr.courseId;
        if (!otherCourse || otherCourse.isActive !== true) continue;
        if (hasScheduleConflict(otherCourse.schedule, targetCourse.schedule)) {
          if (isCheckOnly) {
            return res.status(200).json({
              success: true,
              message: `Cảnh báo không thể gom lớp: Sinh viên bị trùng lịch học với lớp ${otherCourse.courseCode}`,
              data: { valid: false, conflicts: [{ courseCode: otherCourse.courseCode }] }
            });
          }
          return res.status(400).json({
            success: false,
            message: `Sinh viên bị trùng lịch học với lớp ${otherCourse.courseCode}`
          });
        }
      }

      if (isCheckOnly) {
        return res.status(200).json({
          success: true,
          message: 'Kiểm tra lịch học hợp lệ, sẵn sàng gom lớp',
          data: {
            valid: true,
            conflicts: []
          }
        });
      }

      const rollbackMovedEnrollments = async () => {
        if (!sourceEnrollments.length) return;
        await Enrollment.bulkWrite(
          sourceEnrollments.map((enr) => ({
            updateOne: {
              filter: { _id: enr._id, courseId: targetCourse._id },
              update: {
                $set: {
                  courseId: fromCourse._id,
                  completedMaterials: Array.isArray(enr.completedMaterials)
                    ? enr.completedMaterials
                    : []
                }
              }
            }
          })),
          { ordered: false }
        );
      };

      let postTargetCount;
      try {
        const latestTargetEnrolled = await Enrollment.countDocuments({
          courseId: targetCourse._id
        });
        if (latestTargetEnrolled + uniqueStudentIds.length > targetCourse.maxStudents) {
          return res.status(400).json({
            success: false,
            message: 'Lớp đích không đủ chỗ trống để tiếp nhận số lượng sinh viên này'
          });
        }

        const moveResult = await Enrollment.updateMany(
          {
            courseId: fromCourse._id,
            studentId: { $in: uniqueStudentIds }
          },
          {
            $set: {
              courseId: targetCourse._id,
              completedMaterials: []
            }
          }
        );

        if (moveResult.modifiedCount !== uniqueStudentIds.length) {
          await rollbackMovedEnrollments();
          return res.status(400).json({
            success: false,
            message: 'Trạng thái đăng ký lớp nguồn đã thay đổi, vui lòng thử lại'
          });
        }

        postTargetCount = await Enrollment.countDocuments({
          courseId: targetCourse._id
        });

        if (postTargetCount > targetCourse.maxStudents) {
          await rollbackMovedEnrollments();
          return res.status(400).json({
            success: false,
            message: 'Lớp đích không đủ chỗ trống để tiếp nhận số lượng sinh viên này'
          });
        }
      } catch (moveErr) {
        try {
          await rollbackMovedEnrollments();
        } catch (rollbackErr) {
          console.error('Rollback transfer failed:', rollbackErr.message);
        }
        throw moveErr;
      }

      const remainingInSource = await Enrollment.countDocuments({
        courseId: fromCourse._id
      });

      if (remainingInSource === 0) {
        fromCourse.isActive = false;
        await fromCourse.save();
      }

      return res.status(200).json({
        success: true,
        message: 'Gom lớp thành công',
        data: {
          fromCourseId: String(fromCourse._id),
          targetCourseId: String(targetCourse._id),
          transferredCount: uniqueStudentIds.length,
          targetEnrollmentCount: postTargetCount,
          sourceCourseIsActive: fromCourse.isActive
        }
      });
    });
  } catch (err) {
    return next(err);
  }
};

// 15. DELETE /api/admin/courses/:id
const deleteCourse = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID lớp học phần không hợp lệ'
      });
    }

    return await withCourseTransferLocks([id], async () => {
      const course = await Course.findById(id);
      if (!course) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy lớp học phần'
        });
      }

      const assignments = await Assignment.find({ courseId: course._id }).select('_id').lean();
      const assignmentIds = assignments.map((a) => a._id);

      const submissions = assignmentIds.length
        ? await Submission.find({ assignmentId: { $in: assignmentIds } })
            .select('fileUrl')
            .lean()
        : [];

      for (const mat of course.materials || []) {
        if (mat.type === 'pdf' && mat.contentOrUrl) {
          await unlinkFileIfExists(mat.contentOrUrl, 'materials');
        }
      }

      for (const sub of submissions) {
        if (sub.fileUrl) {
          await unlinkFileIfExists(sub.fileUrl, 'submissions');
        }
      }

      if (assignmentIds.length > 0) {
        await Submission.deleteMany({ assignmentId: { $in: assignmentIds } });
        await Assignment.deleteMany({ courseId: course._id });
      }

      await Promise.all([
        Enrollment.deleteMany({ courseId: course._id }),
        Message.deleteMany({ courseId: course._id }),
        Course.findByIdAndDelete(course._id)
      ]);

      return res.status(200).json({
        success: true,
        message: 'Xóa lớp học phần và toàn bộ dữ liệu liên quan thành công',
        data: null
      });
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getDashboard,
  getUsers,
  createUser,
  updateUser,
  resetUserPassword,
  toggleUserLock,
  getSubjects,
  createSubject,
  updateSubject,
  deleteSubject,
  getCourses,
  createCourse,
  updateCourse,
  transferStudents,
  deleteCourse
};
