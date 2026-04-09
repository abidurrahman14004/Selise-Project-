const router = require('express').Router();

const prisma = require('../lib/prisma');
const { authenticate } = require('../lib/auth');

async function ensureEnrollment(userId, lessonId) {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: { id: true, courseId: true },
  });

  if (!lesson) return { error: { status: 404, message: 'Lesson not found' } };

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId: lesson.courseId } },
    select: { id: true, courseId: true },
  });

  if (!enrollment) {
    return { error: { status: 403, message: 'Enroll in the course before tracking progress' } };
  }

  return { lesson, enrollment };
}

// POST /api/progress/sync — save video timestamp
router.post('/sync', authenticate(), async (req, res) => {
  const { lessonId, timestamp, isCompleted } = req.body;

  if (!lessonId || typeof timestamp !== 'number') {
    return res.status(400).json({ success: false, message: 'lessonId and numeric timestamp required' });
  }

  try {
    const access = await ensureEnrollment(req.user.id, lessonId);
    if (access.error) return res.status(access.error.status).json({ success: false, message: access.error.message });

    const progress = await prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId: req.user.id, lessonId } },
      update: { timestamp, isCompleted: !!isCompleted },
      create: { userId: req.user.id, lessonId, timestamp, isCompleted: !!isCompleted },
    });

    const totalLessons = await prisma.lesson.count({ where: { courseId: access.lesson.courseId } });
    const completedLessons = await prisma.lessonProgress.count({
      where: {
        userId: req.user.id,
        isCompleted: true,
        lesson: { courseId: access.lesson.courseId },
      },
    });

    const pct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
    await prisma.enrollment.update({
      where: { id: access.enrollment.id },
      data: {
        progressPercentage: pct,
        isCompleted: pct >= 100,
        ...(pct >= 100 ? { completedAt: new Date() } : {}),
      },
    });

    return res.json({ success: true, data: progress });
  } catch (err) {
    console.error('[POST /api/progress/sync]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/progress?lessonId=xxx — get resume point
router.get('/', authenticate(), async (req, res) => {
  const { lessonId } = req.query;
  if (!lessonId) return res.status(400).json({ success: false, message: 'lessonId required' });

  try {
    const access = await ensureEnrollment(req.user.id, lessonId);
    if (access.error) return res.status(access.error.status).json({ success: false, message: access.error.message });

    const progress = await prisma.lessonProgress.findUnique({
      where: { userId_lessonId: { userId: req.user.id, lessonId } },
    });

    return res.json({ success: true, data: progress || { timestamp: 0, isCompleted: false } });
  } catch (err) {
    console.error('[GET /api/progress]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/progress/course/:courseId — all lesson progress for a course
router.get('/course/:courseId', authenticate(), async (req, res) => {
  try {
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: req.user.id, courseId: req.params.courseId } },
      select: { id: true },
    });

    if (!enrollment) {
      return res.status(403).json({ success: false, message: 'Enroll in the course before tracking progress' });
    }

    const progress = await prisma.lessonProgress.findMany({
      where: {
        userId: req.user.id,
        lesson: { courseId: req.params.courseId },
      },
      include: { lesson: { select: { id: true, title: true, orderIndex: true } } },
      orderBy: { lesson: { orderIndex: 'asc' } },
    });

    return res.json({ success: true, data: progress });
  } catch (err) {
    console.error('[GET /api/progress/course/:courseId]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
