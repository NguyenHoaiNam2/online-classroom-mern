const express = require('express');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');
const {
  createAssignment,
  updateAssignment,
  deleteAssignment,
  getSubmissions,
  getAssignmentDetail
} = require('../controllers/assignmentController');

const router = express.Router();

router.use(verifyToken);

router.post('/', requireRole('teacher'), createAssignment);
router.get('/:id', getAssignmentDetail);
router.put('/:id', requireRole('teacher'), updateAssignment);
router.delete('/:id', requireRole('teacher'), deleteAssignment);
router.get('/:id/submissions', requireRole('teacher'), getSubmissions);

module.exports = router;