const fs = require('fs');
const path = require('path');

const UPLOAD_ROOT = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads');

const uploadFolders = {
  thumbnails: path.join(UPLOAD_ROOT, 'thumbnails'),
  videos: path.join(UPLOAD_ROOT, 'videos'),
  notes: path.join(UPLOAD_ROOT, 'notes'),
};

function ensureUploadDirectories() {
  fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
  Object.values(uploadFolders).forEach(folder => fs.mkdirSync(folder, { recursive: true }));
}

function sanitizeFileName(name) {
  return String(name || 'file')
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function createStoredFileName(originalName = 'file') {
  const ext = path.extname(originalName) || '';
  const base = sanitizeFileName(path.basename(originalName, ext)) || 'file';
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}-${base}${ext}`;
}

function getBackendBaseURL(req) {
  return process.env.PUBLIC_BACKEND_URL || `${req.protocol}://${req.get('host')}`;
}

function toPublicFileURL(req, storagePath) {
  const relativePath = path.relative(UPLOAD_ROOT, storagePath).split(path.sep).join('/');
  return `${getBackendBaseURL(req)}/uploads/${relativePath}`;
}

function createAssetMeta(req, file) {
  if (!file) return null;

  return {
    originalName: file.originalname,
    filename: file.filename,
    mimeType: file.mimetype,
    sizeBytes: file.size,
    storagePath: file.path,
    publicURL: toPublicFileURL(req, file.path),
  };
}

module.exports = {
  UPLOAD_ROOT,
  createAssetMeta,
  createStoredFileName,
  ensureUploadDirectories,
  getBackendBaseURL,
  sanitizeFileName,
  toPublicFileURL,
  uploadFolders,
};
