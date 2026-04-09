const path = require('path');
const multer = require('multer');
const router = require('express').Router();

const prisma = require('../lib/prisma');
const { authenticate } = require('../lib/auth');
const { createAssetMeta, createStoredFileName, ensureUploadDirectories, uploadFolders } = require('../lib/storage');

ensureUploadDirectories();

function createDiskStorage(folderPath) {
  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, folderPath),
    filename: (_req, file, cb) => cb(null, createStoredFileName(file.originalname)),
  });
}

function createUploader({ folderPath, allowedMimeTypes, allowedExtensions = [], fileSize }) {
  return multer({
    storage: createDiskStorage(folderPath),
    limits: { fileSize },
    fileFilter: (_req, file, cb) => {
      const extension = path.extname(file.originalname || '').toLowerCase();
      const isAllowedMime = allowedMimeTypes.some(mimeType => {
        if (mimeType.endsWith('/*')) return file.mimetype.startsWith(mimeType.replace('/*', '/'));
        return file.mimetype === mimeType;
      });
      const isAllowedExtension = allowedExtensions.includes(extension);

      if (!isAllowedMime && !isAllowedExtension) {
        cb(new Error(`Unsupported file type: ${file.mimetype}`));
        return;
      }

      cb(null, true);
    },
  });
}

async function ensureCourseOwnership(req, res, next) {
  const { courseId, lessonId } = req.body;

  try {
    if (['admin', 'super_admin'].includes(req.user.role)) return next();

    let ownerCourseId = courseId;
    if (!ownerCourseId && lessonId) {
      const lesson = await prisma.lesson.findUnique({
        where: { id: lessonId },
        select: { courseId: true },
      });
      ownerCourseId = lesson?.courseId;
    }

    if (!ownerCourseId) return next();

    const course = await prisma.course.findUnique({
      where: { id: ownerCourseId },
      select: { instructorId: true },
    });

    if (!course || course.instructorId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized for this course' });
    }

    next();
  } catch (err) {
    console.error('[uploads ownership check]', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
}

function sendUploadResponse(req, res) {
  const assetMeta = createAssetMeta(req, req.file);
  return res.status(201).json({
    success: true,
    data: {
      url: assetMeta.publicURL,
      meta: assetMeta,
      type: path.basename(path.dirname(req.file.path)),
    },
  });
}

const uploadThumbnail = createUploader({
  folderPath: uploadFolders.thumbnails,
  allowedMimeTypes: ['image/*'],
  fileSize: 5 * 1024 * 1024,
});

const uploadVideo = createUploader({
  folderPath: uploadFolders.videos,
  allowedMimeTypes: ['video/*'],
  fileSize: 500 * 1024 * 1024,
});

const uploadNote = createUploader({
  folderPath: uploadFolders.notes,
  allowedMimeTypes: [
    'application/pdf',
    'text/plain',
    'text/markdown',
    'application/octet-stream',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  allowedExtensions: ['.pdf', '.txt', '.md', '.doc', '.docx'],
  fileSize: 25 * 1024 * 1024,
});

router.post(
  '/thumbnail',
  authenticate(['instructor', 'admin', 'super_admin']),
  uploadThumbnail.single('file'),
  ensureCourseOwnership,
  (req, res) => {
    if (!req.file) return res.status(400).json({ success: false, message: 'Thumbnail file is required' });
    return sendUploadResponse(req, res);
  }
);

router.post(
  '/video',
  authenticate(['instructor', 'admin', 'super_admin']),
  uploadVideo.single('file'),
  ensureCourseOwnership,
  (req, res) => {
    if (!req.file) return res.status(400).json({ success: false, message: 'Video file is required' });
    return sendUploadResponse(req, res);
  }
);

router.post(
  '/note',
  authenticate(['instructor', 'admin', 'super_admin']),
  uploadNote.single('file'),
  ensureCourseOwnership,
  (req, res) => {
    if (!req.file) return res.status(400).json({ success: false, message: 'Class note file is required' });
    return sendUploadResponse(req, res);
  }
);

module.exports = router;
