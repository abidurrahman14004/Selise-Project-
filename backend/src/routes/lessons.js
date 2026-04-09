const router = require('express').Router();

const prisma = require('../lib/prisma');
const { authenticate, verifyToken } = require('../lib/auth');
const { cleanOptionalString, cleanString, normalizeAssetMeta, parseDurationToSeconds } = require('../lib/coursePayload');

function getOptionalUser(req) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return verifyToken(auth.slice(7));
}

async function canAccessLesson(lesson, user) {
  if (!lesson.course.isPublished) {
    return user && (['admin', 'super_admin'].includes(user.role) || user.id === lesson.course.instructorId);
  }

  if (!user) return lesson.orderIndex <= 1;
  if (['admin', 'super_admin'].includes(user.role) || user.id === lesson.course.instructorId) return true;

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: lesson.courseId } },
    select: { id: true },
  });

  return Boolean(enrollment) || lesson.orderIndex <= 1;
}

async function hasFullLessonAccess(lesson, user) {
  if (!user) return false;
  if (['admin', 'super_admin'].includes(user.role) || user.id === lesson.course.instructorId) return true;

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: lesson.courseId } },
    select: { id: true },
  });

  return Boolean(enrollment);
}

function mapLesson(lesson, fullAccess) {
  const previewAccess = lesson.orderIndex <= 1;
  const canViewMedia = fullAccess || previewAccess;
  return {
    id: lesson.id,
    courseId: lesson.courseId,
    title: lesson.title,
    description: lesson.description,
    duration: lesson.duration,
    contentType: lesson.contentType,
    orderIndex: lesson.orderIndex,
    isPublished: lesson.isPublished,
    preview: lesson.orderIndex <= 1,
    access: fullAccess ? 'full' : 'preview',
    videoURL: canViewMedia ? lesson.videoURL : null,
    videoMeta: canViewMedia ? lesson.videoMeta : null,
    mediaURL: canViewMedia ? lesson.mediaURL : null,
    mediaMeta: canViewMedia ? lesson.mediaMeta : null,
    markdownContent: canViewMedia ? lesson.markdownContent : null,
    content: canViewMedia ? lesson.content : null,
  };
}

async function verifyCourseOwnership(courseId, user) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, instructorId: true },
  });

  if (!course) return { error: { status: 404, message: 'Course not found' } };
  if (!['admin', 'super_admin'].includes(user.role) && course.instructorId !== user.id) {
    return { error: { status: 403, message: 'Not authorized for this course' } };
  }

  return { course };
}

function validateLessonPayload({ title, orderIndex, contentType, videoURL, mediaURL, markdownContent }) {
  if (!title || orderIndex === undefined || orderIndex === null) {
    return 'title and orderIndex are required';
  }

  if (contentType === 'VIDEO' && !videoURL) {
    return 'Video lessons must include a video upload or URL';
  }

  if (contentType !== 'QUIZ' && !mediaURL && !markdownContent) {
    return 'Lesson class notes are required';
  }

  return null;
}

// GET /api/lessons?courseId=xxx — list lessons for a course
router.get('/', async (req, res) => {
  const { courseId } = req.query;
  if (!courseId) return res.status(400).json({ success: false, message: 'courseId required' });

  try {
    const user = getOptionalUser(req);
    const enrollment = user
      ? await prisma.enrollment.findUnique({
          where: { userId_courseId: { userId: user.id, courseId } },
          select: { id: true },
        })
      : null;

    const hasEnrollment = Boolean(enrollment);

    const lessons = await prisma.lesson.findMany({
      where: { courseId, isPublished: true },
      orderBy: { orderIndex: 'asc' },
      include: {
        course: {
          select: {
            id: true,
            instructorId: true,
            isPublished: true,
          },
        },
      },
    });

    const mapped = lessons
      .filter(lesson => lesson.course.isPublished || (user && (['admin', 'super_admin'].includes(user.role) || user.id === lesson.course.instructorId)))
      .map(lesson => {
        const fullAccess = Boolean(user) && (['admin', 'super_admin'].includes(user.role) || user.id === lesson.course.instructorId || hasEnrollment);
        return mapLesson(lesson, fullAccess);
      });

    return res.json({ success: true, data: mapped });
  } catch (err) {
    console.error('[GET /api/lessons]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/lessons/:id — single lesson with enrollment-aware access
router.get('/:id', async (req, res) => {
  try {
    const lesson = await prisma.lesson.findUnique({
      where: { id: req.params.id },
      include: {
        course: { select: { id: true, title: true, instructorId: true, isPublished: true } },
      },
    });

    if (!lesson || !lesson.isPublished) {
      return res.status(404).json({ success: false, message: 'Lesson not found' });
    }

    const user = getOptionalUser(req);
    const allowed = await canAccessLesson(lesson, user);
    if (!allowed) {
      return res.status(403).json({ success: false, message: 'Enroll in the course to access this lesson' });
    }

    const fullAccess = await hasFullLessonAccess(lesson, user);

    return res.json({ success: true, data: mapLesson(lesson, fullAccess) });
  } catch (err) {
    console.error('[GET /api/lessons/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// POST /api/lessons — create lesson (instructor/admin)
router.post('/', authenticate(['instructor', 'admin', 'super_admin']), async (req, res) => {
  const courseId = cleanOptionalString(req.body.courseId);
  const title = cleanString(req.body.title);
  const orderIndex = req.body.orderIndex;
  const contentType = cleanString(req.body.contentType || req.body.type || 'VIDEO').toUpperCase();
  const videoURL = cleanOptionalString(req.body.videoURL);
  const mediaURL = cleanOptionalString(req.body.mediaURL);
  const markdownContent = cleanOptionalString(req.body.markdownContent || req.body.markdown);

  const validationError = validateLessonPayload({ title, orderIndex, contentType, videoURL, mediaURL, markdownContent });
  if (!courseId || validationError) {
    return res.status(400).json({ success: false, message: validationError || 'courseId is required' });
  }

  const ownership = await verifyCourseOwnership(courseId, req.user);
  if (ownership.error) return res.status(ownership.error.status).json({ success: false, message: ownership.error.message });

  try {
    const lesson = await prisma.lesson.create({
      data: {
        courseId,
        title,
        description: cleanOptionalString(req.body.description),
        videoURL,
        videoMeta: normalizeAssetMeta(req.body.videoMeta),
        mediaURL,
        mediaMeta: normalizeAssetMeta(req.body.mediaMeta),
        markdownContent,
        orderIndex: Number(orderIndex),
        duration: parseDurationToSeconds(req.body.duration),
        contentType,
        content: cleanOptionalString(req.body.content),
        isPublished: req.body.isPublished !== false,
      },
    });

    return res.status(201).json({ success: true, data: lesson });
  } catch (err) {
    console.error('[POST /api/lessons]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PUT /api/lessons/:id — update lesson
router.put('/:id', authenticate(['instructor', 'admin', 'super_admin']), async (req, res) => {
  try {
    const lesson = await prisma.lesson.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        courseId: true,
        contentType: true,
        title: true,
        orderIndex: true,
        videoURL: true,
        mediaURL: true,
        markdownContent: true,
      },
    });
    if (!lesson) return res.status(404).json({ success: false, message: 'Lesson not found' });

    const ownership = await verifyCourseOwnership(lesson.courseId, req.user);
    if (ownership.error) return res.status(ownership.error.status).json({ success: false, message: ownership.error.message });

    const contentType = cleanString(req.body.contentType || req.body.type || lesson.contentType).toUpperCase();
    const nextVideoURL = req.body.videoURL !== undefined ? cleanOptionalString(req.body.videoURL) : undefined;
    const nextMediaURL = req.body.mediaURL !== undefined ? cleanOptionalString(req.body.mediaURL) : undefined;
    const nextMarkdown = req.body.markdownContent !== undefined || req.body.markdown !== undefined
      ? cleanOptionalString(req.body.markdownContent || req.body.markdown)
      : undefined;

    const validationError = validateLessonPayload({
      title: req.body.title !== undefined ? cleanString(req.body.title) : lesson.title,
      orderIndex: req.body.orderIndex !== undefined ? req.body.orderIndex : lesson.orderIndex,
      contentType,
      videoURL: nextVideoURL !== undefined ? nextVideoURL : lesson.videoURL,
      mediaURL: nextMediaURL !== undefined ? nextMediaURL : lesson.mediaURL,
      markdownContent: nextMarkdown !== undefined ? nextMarkdown : lesson.markdownContent,
    });

    if (req.body.title !== undefined || req.body.orderIndex !== undefined || nextVideoURL !== undefined || nextMediaURL !== undefined || nextMarkdown !== undefined || req.body.contentType !== undefined || req.body.type !== undefined) {
      if (validationError) {
        return res.status(400).json({ success: false, message: validationError });
      }
    }

    const updated = await prisma.lesson.update({
      where: { id: req.params.id },
      data: {
        ...(req.body.title !== undefined ? { title: cleanString(req.body.title) } : {}),
        ...(req.body.description !== undefined ? { description: cleanOptionalString(req.body.description) } : {}),
        ...(req.body.videoURL !== undefined ? { videoURL: nextVideoURL } : {}),
        ...(req.body.videoMeta !== undefined ? { videoMeta: normalizeAssetMeta(req.body.videoMeta) } : {}),
        ...(req.body.mediaURL !== undefined ? { mediaURL: nextMediaURL } : {}),
        ...(req.body.mediaMeta !== undefined ? { mediaMeta: normalizeAssetMeta(req.body.mediaMeta) } : {}),
        ...(req.body.markdownContent !== undefined || req.body.markdown !== undefined ? { markdownContent: nextMarkdown } : {}),
        ...(req.body.orderIndex !== undefined ? { orderIndex: Number(req.body.orderIndex) } : {}),
        ...(req.body.duration !== undefined ? { duration: parseDurationToSeconds(req.body.duration) } : {}),
        ...(req.body.contentType !== undefined || req.body.type !== undefined ? { contentType } : {}),
        ...(req.body.content !== undefined ? { content: cleanOptionalString(req.body.content) } : {}),
        ...(req.body.isPublished !== undefined ? { isPublished: req.body.isPublished === true } : {}),
      },
    });

    return res.json({ success: true, data: updated });
  } catch (err) {
    console.error('[PUT /api/lessons/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// DELETE /api/lessons/:id — owner/admin
router.delete('/:id', authenticate(['instructor', 'admin', 'super_admin']), async (req, res) => {
  try {
    const lesson = await prisma.lesson.findUnique({
      where: { id: req.params.id },
      select: { courseId: true },
    });
    if (!lesson) return res.status(404).json({ success: false, message: 'Lesson not found' });

    const ownership = await verifyCourseOwnership(lesson.courseId, req.user);
    if (ownership.error) return res.status(ownership.error.status).json({ success: false, message: ownership.error.message });

    await prisma.lesson.delete({ where: { id: req.params.id } });
    return res.json({ success: true, message: 'Lesson deleted' });
  } catch (err) {
    console.error('[DELETE /api/lessons/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
