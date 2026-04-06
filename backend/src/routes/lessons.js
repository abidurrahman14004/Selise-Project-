const router = require('express').Router();
const prisma = require('../lib/prisma');
const { authenticate } = require('../lib/auth');

// GET /api/lessons?courseId=xxx — list lessons for a course
router.get('/', async (req, res) => {
  const { courseId } = req.query;
  if (!courseId) return res.status(400).json({ success: false, message: 'courseId required' });

  try {
    const lessons = await prisma.lesson.findMany({
      where: { courseId, isPublished: true },
      orderBy: { orderIndex: 'asc' },
    });

    return res.json({ success: true, data: lessons });
  } catch (err) {
    console.error('[GET /api/lessons]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/lessons/:id — single lesson
router.get('/:id', async (req, res) => {
  try {
    const lesson = await prisma.lesson.findUnique({
      where: { id: req.params.id },
      include: { course: { select: { id: true, title: true, instructorId: true } } },
    });
    if (!lesson) return res.status(404).json({ success: false, message: 'Lesson not found' });
    return res.json({ success: true, data: lesson });
  } catch (err) {
    console.error('[GET /api/lessons/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// POST /api/lessons — create lesson (instructor/admin)
router.post('/', authenticate(['instructor', 'admin']), async (req, res) => {
  const { courseId, title, description, videoURL, orderIndex, duration, contentType, content } = req.body;

  if (!courseId || !title || orderIndex === undefined) {
    return res.status(400).json({ success: false, message: 'courseId, title, and orderIndex are required' });
  }

  // Verify ownership
  if (req.user.role !== 'admin') {
    const course = await prisma.course.findUnique({ where: { id: courseId }, select: { instructorId: true } });
    if (!course || course.instructorId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized for this course' });
    }
  }

  try {
    const lesson = await prisma.lesson.create({
      data: {
        courseId,
        title,
        description: description || null,
        videoURL: videoURL || null,
        orderIndex: Number(orderIndex),
        duration: duration ? Number(duration) : null,
        contentType: contentType || 'VIDEO',
        content: content || null,
        isPublished: true,
      },
    });
    return res.status(201).json({ success: true, data: lesson });
  } catch (err) {
    console.error('[POST /api/lessons]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PUT /api/lessons/:id
router.put('/:id', authenticate(['instructor', 'admin']), async (req, res) => {
  try {
    const lesson = await prisma.lesson.findUnique({ where: { id: req.params.id }, select: { courseId: true } });
    if (!lesson) return res.status(404).json({ success: false, message: 'Lesson not found' });

    if (req.user.role !== 'admin') {
      const course = await prisma.course.findUnique({ where: { id: lesson.courseId }, select: { instructorId: true } });
      if (course.instructorId !== req.user.id) return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const updated = await prisma.lesson.update({ where: { id: req.params.id }, data: req.body });
    return res.json({ success: true, data: updated });
  } catch (err) {
    console.error('[PUT /api/lessons/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// DELETE /api/lessons/:id
router.delete('/:id', authenticate(['admin']), async (req, res) => {
  try {
    await prisma.lesson.delete({ where: { id: req.params.id } });
    return res.json({ success: true, message: 'Lesson deleted' });
  } catch (err) {
    console.error('[DELETE /api/lessons/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
