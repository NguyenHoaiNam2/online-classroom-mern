const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Message = require('../models/Message');

const isValidObjectId = (id) =>
  Boolean(id) && mongoose.Types.ObjectId.isValid(id) && /^[0-9a-fA-F]{24}$/.test(String(id));

const registerChatSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token || typeof token !== 'string') {
        return next(new Error('Authentication required'));
      }
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (!decoded || !isValidObjectId(decoded.id)) {
        return next(new Error('Invalid token'));
      }
      const user = await User.findById(decoded.id).select('-password');
      if (!user) {
        return next(new Error('User not found'));
      }
      if (user.isLocked === true) {
        return next(new Error('Account locked'));
      }
      if (decoded.tokenVersion !== user.tokenVersion) {
        return next(new Error('Token expired'));
      }
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('join_course', async (courseId, callback) => {
      try {
        if (!isValidObjectId(courseId)) {
          return callback?.({ success: false, message: 'Invalid course ID' });
        }
        const course = await Course.findById(courseId);
        if (!course) {
          return callback?.({ success: false, message: 'Course not found' });
        }
        const isTeacher = course.teacherId.equals(socket.user._id);
        const isAdmin = socket.user.role === 'admin';
        let hasAccess = isTeacher || isAdmin;
        if (!hasAccess) {
          const enrollment = await Enrollment.findOne({ studentId: socket.user._id, courseId });
          hasAccess = !!enrollment;
        }
        if (!hasAccess) {
          return callback?.({ success: false, message: 'Not enrolled in this course' });
        }
        socket.join(courseId);
        callback?.({ success: true, message: 'Joined course chat' });
      } catch (err) {
        callback?.({ success: false, message: 'Failed to join course' });
      }
    });

    socket.on('send_message', async ({ courseId, content }, callback) => {
      try {
        if (!isValidObjectId(courseId)) {
          return callback?.({ success: false, message: 'Invalid course ID' });
        }
        if (!content || !content.trim()) {
          return callback?.({ success: false, message: 'Message content required' });
        }
        if (!socket.rooms.has(courseId)) {
          return callback?.({ success: false, message: 'Not in course room' });
        }
        const course = await Course.findById(courseId);
        if (!course) {
          return callback?.({ success: false, message: 'Course not found' });
        }
        const isTeacher = course.teacherId.equals(socket.user._id);
        const isAdmin = socket.user.role === 'admin';
        let hasAccess = isTeacher || isAdmin;
        if (!hasAccess) {
          const enrollment = await Enrollment.findOne({ studentId: socket.user._id, courseId });
          hasAccess = !!enrollment;
        }
        if (!hasAccess) {
          return callback?.({ success: false, message: 'Not enrolled in this course' });
        }
        const message = new Message({
          courseId,
          senderId: socket.user._id,
          content: content.trim()
        });
        await message.save();
        await message.populate('senderId', 'userCode name role');
        const messageData = {
          _id: message._id,
          courseId: message.courseId,
          senderId: {
            _id: message.senderId._id,
            userCode: message.senderId.userCode,
            name: message.senderId.name,
            role: message.senderId.role
          },
          content: message.content,
          createdAt: message.createdAt
        };
        io.to(courseId).emit('receive_message', messageData);
        callback?.({ success: true, message: 'Message sent', data: messageData });
      } catch (err) {
        callback?.({ success: false, message: 'Failed to send message' });
      }
    });

    socket.on('disconnect', () => {
    });
  });
};

module.exports = { registerChatSocket };