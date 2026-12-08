const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { MATERIALS_DIR, SUBMISSIONS_DIR, unlinkFileIfExists } = require('../utils/fileHelper');

const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.txt', '.png', '.jpg', '.jpeg', '.mp4', '.webm', '.mov'];
const BLOCKED_EXTENSIONS = ['.exe', '.bat', '.sh', '.cmd', '.msi', '.com', '.scr', '.ps1', '.vbs'];

const decodeOriginalName = (name = '') => {
  if (/[^\u0000-\u00ff]/.test(name)) return name;
  const decoded = Buffer.from(name, 'latin1').toString('utf8');
  return decoded.includes('\ufffd') ? name : decoded;
};

const fileFilter = (req, file, cb) => {
  file.originalname = decodeOriginalName(file.originalname);
  const ext = path.extname(file.originalname).toLowerCase();
  if (BLOCKED_EXTENSIONS.includes(ext)) {
    return cb(new Error('Loại file không được phép tải lên'), false);
  }
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return cb(new Error('Chỉ chấp nhận PDF, tài liệu Office, hình ảnh, video'), false);
  }
  cb(null, true);
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const isMaterial = req.path?.includes('materials') || req.baseUrl?.includes('materials') || req.originalUrl?.includes('/materials');
    const destDir = isMaterial ? MATERIALS_DIR : SUBMISSIONS_DIR;
    cb(null, destDir);
  },
  filename: (req, file, cb) => {
    const originalName = decodeOriginalName(file.originalname);
    file.originalname = originalName;
    const ext = path.extname(originalName);
    const baseName = path.basename(originalName, ext);
    const safeBaseName = baseName.replace(/[^a-zA-Z0-9_-]/g, '_');
    const uniqueName = `${safeBaseName}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024,
    files: 1
  }
});

const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File quá lớn, tối đa 20MB'
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Chỉ được tải lên 1 file mỗi lần'
      });
    }
    return res.status(400).json({
      success: false,
      message: `Lỗi tải file: ${err.message}`
    });
  }
  if (err.message?.includes('không được phép') || err.message?.includes('Chỉ chấp nhận')) {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }
  next(err);
};

const cleanupUploadedFile = (req, res, next) => {
  const originalNext = next;
  next = (err) => {
    if (req.file && err) {
      unlinkFileIfExists(req.file.path, req.path?.includes('materials') ? 'materials' : 'submissions');
    }
    originalNext(err);
  };
  next();
};

module.exports = {
  upload,
  handleMulterError,
  cleanupUploadedFile
};