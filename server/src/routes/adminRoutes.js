const express = require('express');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');
const {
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
} = require('../controllers/adminController');

const router = express.Router();

router.use(verifyToken, requireRole('admin'));

router.get('/dashboard', getDashboard);

router.get('/users', getUsers);
router.post('/users', createUser);
router.put('/users/:id', updateUser);
router.patch('/users/:id/reset-password', resetUserPassword);
router.patch('/users/:id/lock', toggleUserLock);

router.get('/subjects', getSubjects);
router.post('/subjects', createSubject);
router.put('/subjects/:id', updateSubject);
router.delete('/subjects/:id', deleteSubject);

router.get('/courses', getCourses);
router.post('/courses', createCourse);
router.patch('/courses/:id', updateCourse);
router.post('/courses/:fromId/transfer', transferStudents);
router.delete('/courses/:id', deleteCourse);

module.exports = router;
