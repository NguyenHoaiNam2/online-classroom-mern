const express = require('express');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');
const {
  getMyCourses,
  enrollCourse,
  toggleProgress,
  dropCourse
} = require('../controllers/enrollmentController');

const router = express.Router();

router.use(verifyToken);

router.get('/my-courses', requireRole('student'), getMyCourses);
router.post('/', requireRole('student'), enrollCourse);
router.patch('/:courseId/progress', requireRole('student'), toggleProgress);
router.delete('/:courseId', requireRole('student'), dropCourse);

module.exports = router;