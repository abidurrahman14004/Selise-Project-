const router = require('express').Router();
const prisma = require('../lib/prisma');
const { authenticate } = require('../lib/auth');

// GET /api/enrollments — current user's enrollments with course data
router.get('/', authenticate(), async (req, res) => {
  try {
    const enrollments = await prisma.enrollment.findMany({
      where: { userId: req.user.id },
      include: {
        course: {
          include: {
            instructor: { select: { firstName: true, lastName: true } },
            _count: { select: { lessons: true } },
          },
        },
      },
      orderBy: { enrolledAt: 'desc' },
    });

    const mapped = enrollments.map(e => ({
      id: e.id,
      courseId: e.courseId,
      progressPercentage: e.progressPercentage,
      isCompleted: e.isCompleted,
      enrolledAt: e.enrolledAt,
      course: {
        id: e.course.id,
        title: e.course.title,
        thumbnail: e.course.thumbnailURL,
        instructor: `${e.course.instructor.firstName} ${e.course.instructor.lastName}`,
        lessonsCount: e.course._count.lessons,
        category: e.course.category || 'Development',
        duration: `${Math.round(e.course._count.lessons * 0.5)} hours`,
      },
    }));

    return res.json({ success: true, data: mapped });
  } catch (err) {
    console.error('[GET /api/enrollments]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// POST /api/enrollments — enroll in a course
router.post('/', authenticate(), async (req, res) => {
  const { courseId } = req.body;
  if (!courseId) return res.status(400).json({ success: false, message: 'courseId required' });

  try {
    // Check if already enrolled
    const existing = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: req.user.id, courseId } },
    });
    if (existing) return res.status(409).json({ success: false, message: 'Already enrolled' });

    const enrollment = await prisma.enrollment.create({
      data: { userId: req.user.id, courseId },
    });

    return res.status(201).json({ success: true, message: 'Enrolled successfully', data: enrollment });
  } catch (err) {
    console.error('[POST /api/enrollments]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PUT /api/enrollments/:id — update progress
router.put('/:id', authenticate(), async (req, res) => {
  const { progressPercentage, isCompleted } = req.body;

  try {
    const updateData = {};
    if (progressPercentage !== undefined) updateData.progressPercentage = progressPercentage;
    if (isCompleted !== undefined) {
      updateData.isCompleted = isCompleted;
      if (isCompleted) updateData.completedAt = new Date();
    }

    const enrollment = await prisma.enrollment.update({
      where: { id: req.params.id },
      data: updateData,
    });

    return res.json({ success: true, data: enrollment });
  } catch (err) {
    console.error('[PUT /api/enrollments/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
