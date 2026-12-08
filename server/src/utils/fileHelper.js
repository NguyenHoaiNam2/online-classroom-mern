const fs = require('fs');
const path = require('path');

const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');
const MATERIALS_DIR = path.resolve(UPLOADS_ROOT, 'materials');
const SUBMISSIONS_DIR = path.resolve(UPLOADS_ROOT, 'submissions');
const ALLOWED_SUBDIRS = new Set(['materials', 'submissions']);

const isWithinDir = (resolvedPath, baseDir) => {
  const prefix = baseDir.endsWith(path.sep) ? baseDir : baseDir + path.sep;
  if (process.platform === 'win32') {
    return resolvedPath.toLowerCase().startsWith(prefix.toLowerCase());
  }
  return resolvedPath.startsWith(prefix);
};

const ensureUploadDirs = () => {
  fs.mkdirSync(MATERIALS_DIR, { recursive: true });
  fs.mkdirSync(SUBMISSIONS_DIR, { recursive: true });
};

const resolveUploadPath = (subDir, storedPathOrName) => {
  if (!ALLOWED_SUBDIRS.has(subDir)) {
    return null;
  }
  if (typeof storedPathOrName !== 'string') {
    return null;
  }
  const trimmed = storedPathOrName.trim();
  if (!trimmed || trimmed.includes('\0') || /^https?:\/\//i.test(trimmed)) {
    return null;
  }

  const normalized = trimmed.replace(/\\/g, '/');
  const fileName = path.posix.basename(normalized);
  if (!fileName || fileName === '.' || fileName === '..' || fileName.toLowerCase() === '.gitkeep') {
    return null;
  }

  const baseDir = path.resolve(UPLOADS_ROOT, subDir);
  const resolved = path.resolve(baseDir, fileName);
  if (!isWithinDir(resolved, baseDir)) {
    return null;
  }

  return resolved;
};

const unlinkFileIfExists = async (target, subDir = null) => {
  if (!target || typeof target !== 'string') {
    return false;
  }
  const trimmed = target.trim();
  if (!trimmed || trimmed.includes('\0') || /^https?:\/\//i.test(trimmed)) {
    return false;
  }

  let safePath = null;
  if (subDir !== null && subDir !== undefined) {
    safePath = resolveUploadPath(subDir, trimmed);
  } else if (path.isAbsolute(trimmed)) {
    const resolved = path.resolve(trimmed);
    const inAllowedDir =
      isWithinDir(resolved, MATERIALS_DIR) || isWithinDir(resolved, SUBMISSIONS_DIR);
    if (inAllowedDir && path.basename(resolved).toLowerCase() !== '.gitkeep') {
      safePath = resolved;
    }
  } else {
    const normalized = trimmed.replace(/\\/g, '/').replace(/^\/+/, '');
    const match = normalized.match(/^(?:uploads\/)?(materials|submissions)\/(.+)$/);
    if (match) {
      safePath = resolveUploadPath(match[1], match[2]);
    }
  }

  if (!safePath) {
    return false;
  }

  try {
    await fs.promises.unlink(safePath);
    return true;
  } catch (err) {
    if (err.code === 'ENOENT') {
      return false;
    }
    console.error('Failed to unlink file:', safePath, err.message);
    return false;
  }
};

module.exports = {
  UPLOADS_ROOT,
  MATERIALS_DIR,
  SUBMISSIONS_DIR,
  ensureUploadDirs,
  resolveUploadPath,
  unlinkFileIfExists
};
