const router = require('express').Router();
const prisma = require('../lib/prisma');
const { authenticate } = require('../lib/auth');

// POST /api/progress/sync — save video timestamp
router.post('/sync', authenticate(), async (req, res) => {
  const { lessonId, timestamp, isCompleted } = req.body;

  if (!lessonId || typeof timestamp !== 'number') {
    return res.status(400).json({ success: false, message: 'lessonId and numeric timestamp required' });
  }

  try {
    const progress = await prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId: req.user.id, lessonId } },
      update: { timestamp, isCompleted: !!isCompleted },
      create: { userId: req.user.id, lessonId, timestamp, isCompleted: !!isCompleted },
    });

    // If lesson completed, recalculate enrollment progress
    if (isCompleted) {
      const lesson = await prisma.lesson.findUnique({ where: { id: lessonId }, select: { courseId: true } });
      if (lesson) {
        const totalLessons = await prisma.lesson.count({ where: { courseId: lesson.courseId } });
        const completedLessons = await prisma.lessonProgress.count({
          where: {
            userId: req.user.id,
            isCompleted: true,
            lesson: { courseId: lesson.courseId },
          },
        });

        const pct = Math.round((completedLessons / totalLessons) * 100);
        await prisma.enrollment.updateMany({
          where: { userId: req.user.id, courseId: lesson.courseId },
          data: {
            progressPercentage: pct,
            isCompleted: pct >= 100,
            ...(pct >= 100 ? { completedAt: new Date() } : {}),
          },
        });
      }
    }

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
    const progress = await prisma.lessonProgress.findMany({
      where: {
        userId: req.user.id,
        lesson: { courseId: req.params.courseId },
      },
      include: { lesson: { select: { id: true, title: true, orderIndex: true } } },
    });

    return res.json({ success: true, data: progress });
  } catch (err) {
    console.error('[GET /api/progress/course/:courseId]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
