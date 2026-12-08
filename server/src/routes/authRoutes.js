const express = require('express');
const { verifyToken } = require('../middleware/authMiddleware');
const { login, getMe, changePassword } = require('../controllers/authController');

const router = express.Router();

router.post('/login', login);
router.get('/me', verifyToken, getMe);
router.patch('/change-password', verifyToken, changePassword);

module.exports = router;
