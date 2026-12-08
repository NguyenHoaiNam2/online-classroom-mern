const { unlinkFileIfExists } = require('../utils/fileHelper');

const cleanupUploadedFiles = (req) => {
  if (!req) return;
  if (req.file && req.file.path) {
    unlinkFileIfExists(req.file.path).catch(() => {});
  }
  if (Array.isArray(req.files)) {
    for (const file of req.files) {
      if (file && file.path) {
        unlinkFileIfExists(file.path).catch(() => {});
      }
    }
  } else if (req.files && typeof req.files === 'object') {
    for (const fileList of Object.values(req.files)) {
      if (Array.isArray(fileList)) {
        for (const file of fileList) {
          if (file && file.path) {
            unlinkFileIfExists(file.path).catch(() => {});
          }
        }
      }
    }
  }
};

const getDuplicateKeyMessage = (err) => {
  const writeErr = err.writeErrors?.[0]?.err || err.writeErrors?.[0];
  const keys = Array.from(
    new Set([
      ...Object.keys(err.keyPattern || {}),
      ...Object.keys(err.cause?.keyPattern || {}),
      ...Object.keys(err.keyValue || {}),
      ...Object.keys(err.cause?.keyValue || {}),
      ...Object.keys(writeErr?.keyPattern || {}),
      ...Object.keys(writeErr?.keyValue || {}),
    ])
  );

  if (keys.includes('studentId') && keys.includes('courseId')) {
    return 'Sinh viên đã đăng ký lớp học này rồi';
  }
  if (keys.includes('assignmentId') && keys.includes('studentId')) {
    return 'Sinh viên đã nộp bài cho bài tập này rồi';
  }
  if (keys.includes('email')) {
    return 'Email đã tồn tại trong hệ thống';
  }
  if (keys.includes('userCode')) {
    return 'Mã người dùng đã tồn tại';
  }
  if (keys.includes('subjectCode')) {
    return 'Mã môn học đã tồn tại';
  }
  if (keys.includes('courseCode')) {
    return 'Mã lớp học phần đã tồn tại';
  }

  if (keys.length === 0) {
    const rawMsg = writeErr?.errmsg || writeErr?.message || err.message || '';
    if (
      /\bstudentId_1_courseId_1\b/.test(rawMsg) ||
      /\bdup key:\s*\{[^}]*\bstudentId:[^}]*\bcourseId:/.test(rawMsg)
    ) {
      return 'Sinh viên đã đăng ký lớp học này rồi';
    }
    if (
      /\bassignmentId_1_studentId_1\b/.test(rawMsg) ||
      /\bdup key:\s*\{[^}]*\bassignmentId:[^}]*\bstudentId:/.test(rawMsg)
    ) {
      return 'Sinh viên đã nộp bài cho bài tập này rồi';
    }
    if (/\bemail_1\b/.test(rawMsg) || /\bdup key:\s*\{\s*email:/.test(rawMsg)) {
      return 'Email đã tồn tại trong hệ thống';
    }
    if (/\buserCode_1\b/.test(rawMsg) || /\bdup key:\s*\{\s*userCode:/.test(rawMsg)) {
      return 'Mã người dùng đã tồn tại';
    }
    if (/\bsubjectCode_1\b/.test(rawMsg) || /\bdup key:\s*\{\s*subjectCode:/.test(rawMsg)) {
      return 'Mã môn học đã tồn tại';
    }
    if (/\bcourseCode_1\b/.test(rawMsg) || /\bdup key:\s*\{\s*courseCode:/.test(rawMsg)) {
      return 'Mã lớp học phần đã tồn tại';
    }
  }

  return 'Dữ liệu bị trùng lặp trong hệ thống';
};

const getMulterErrorMessage = (err) => {
  switch (err.code) {
    case 'LIMIT_FILE_SIZE':
      return 'Kích thước tệp vượt quá giới hạn tối đa 20MB';
    case 'LIMIT_UNEXPECTED_FILE':
      return 'Trường tệp tải lên không hợp lệ hoặc vượt quá số lượng cho phép';
    case 'LIMIT_FILE_COUNT':
      return 'Số lượng tệp vượt quá giới hạn cho phép';
    default:
      return `Lỗi tải tệp lên: ${err.message || 'Không hợp lệ'}`;
  }
};

function errorMiddleware(err, req, res, next) {
  cleanupUploadedFiles(req);

  if (res.headersSent) {
    return next(err);
  }

  let statusCode = 500;
  let message = 'Lỗi máy chủ nội bộ';

  const dupCode = err.code || (err.cause && err.cause.code);

  if (
    (err instanceof SyntaxError && err.status === 400 && 'body' in err) ||
    err.type === 'entity.parse.failed'
  ) {
    statusCode = 400;
    message = 'Dữ liệu JSON gửi lên không hợp lệ';
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Dữ liệu gửi lên vượt quá giới hạn cho phép (1MB)';
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Giá trị không hợp lệ cho trường ${err.path || 'dữ liệu'}`;
  } else if (dupCode === 11000 || dupCode === 11001) {
    statusCode = 400;
    message = getDuplicateKeyMessage(err);
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    const details = Object.values(err.errors || {})
      .map((e) => e.message)
      .filter(Boolean)
      .join('; ');
    message = details || 'Dữ liệu không hợp lệ';
  } else if (err.name === 'MulterError') {
    statusCode = 400;
    message = getMulterErrorMessage(err);
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Token không hợp lệ';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Phiên đăng nhập đã hết hạn';
  } else if (Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode < 600) {
    statusCode = err.statusCode;
    message = err.message || 'Yêu cầu không hợp lệ';
  } else if (Number.isInteger(err.status) && err.status >= 400 && err.status < 600) {
    statusCode = err.status;
    message = err.message || 'Yêu cầu không hợp lệ';
  }

  const payload = { success: false, message };
  if (process.env.NODE_ENV !== 'production' && statusCode >= 500 && err.stack) {
    payload.stack = err.stack;
  }

  return res.status(statusCode).json(payload);
}

module.exports = errorMiddleware;
