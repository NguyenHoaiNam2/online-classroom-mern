const express = require('express');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');
const {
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
} = require('../controllers/courseController');
const { upload, handleMulterError, cleanupUploadedFile } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(verifyToken);

router.get('/subjects', requireRole('teacher', 'admin'), getSubjectsForTeacher);
router.get('/my-teaching', requireRole('teacher'), getMyTeachingCourses);
router.post('/', requireRole('teacher'), createCourse);

router.get('/', getCourses);
router.get('/:id', getCourseDetail);
router.get('/:id/materials/:matId/download', downloadMaterial);
router.get('/:id/messages', getCourseMessages);

router.put('/:id', requireRole('teacher'), updateCourse);
router.patch('/:id/live', requireRole('teacher'), toggleLive);
router.delete('/:id', requireRole('teacher'), deleteCourse);

router.post('/:id/materials', requireRole('teacher'), upload.single('file'), handleMulterError, cleanupUploadedFile, addMaterial);
router.delete('/:id/materials/:matId', requireRole('teacher'), deleteMaterial);

router.post('/:id/announcements', requireRole('teacher'), addAnnouncement);
router.get('/:id/students', requireRole('teacher', 'admin'), getStudents);

module.exports = router;