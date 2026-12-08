const express = require('express');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');
const {
  createSubmission,
  gradeSubmission,
  downloadSubmission,
  getSubmissionDetail
} = require('../controllers/submissionController');
const { upload, handleMulterError, cleanupUploadedFile } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(verifyToken);

router.post('/', requireRole('student'), upload.single('file'), handleMulterError, cleanupUploadedFile, createSubmission);
router.get('/:id', getSubmissionDetail);
router.get('/:id/download', downloadSubmission);
router.patch('/:id/grade', requireRole('teacher'), gradeSubmission);

module.exports = router;