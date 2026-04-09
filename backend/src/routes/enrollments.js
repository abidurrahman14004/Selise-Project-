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

    const mapped = enrollments.map(enrollment => ({
      id: enrollment.id,
      courseId: enrollment.courseId,
      progressPercentage: enrollment.progressPercentage,
      isCompleted: enrollment.isCompleted,
      enrolledAt: enrollment.enrolledAt,
      course: {
        id: enrollment.course.id,
        title: enrollment.course.title,
        thumbnail: enrollment.course.thumbnailURL,
        instructor: `${enrollment.course.instructor.firstName} ${enrollment.course.instructor.lastName}`,
        lessonsCount: enrollment.course._count.lessons,
        category: enrollment.course.category || 'Development',
        duration: enrollment.course.totalDuration || `${Math.max(enrollment.course._count.lessons, 1)} lessons`,
      },
    }));

    return res.json({ success: true, data: mapped });
  } catch (err) {
    console.error('[GET /api/enrollments]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// POST /api/enrollments — enroll in a free course or a course already paid for
router.post('/', authenticate(), async (req, res) => {
  const { courseId } = req.body;
  if (!courseId) return res.status(400).json({ success: false, message: 'courseId required' });

  try {
    const [course, existingEnrollment] = await Promise.all([
      prisma.course.findUnique({
        where: { id: courseId },
        select: { id: true, title: true, price: true, isPublished: true },
      }),
      prisma.enrollment.findUnique({
        where: { userId_courseId: { userId: req.user.id, courseId } },
      }),
    ]);

    if (!course || !course.isPublished) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    if (existingEnrollment) {
      return res.status(409).json({ success: false, message: 'Already enrolled' });
    }

    if (!['admin', 'super_admin'].includes(req.user.role) && Number(course.price || 0) > 0) {
      const successfulPayment = await prisma.paymentItem.findFirst({
        where: {
          courseId,
          payment: {
            userId: req.user.id,
            status: 'PAID',
          },
        },
        select: { id: true },
      });

      if (!successfulPayment) {
        return res.status(402).json({
          success: false,
          message: 'Payment is required before enrolling in this course',
        });
      }
    }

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
    const enrollment = await prisma.enrollment.findUnique({
      where: { id: req.params.id },
      select: { id: true, userId: true },
    });

    if (!enrollment) return res.status(404).json({ success: false, message: 'Enrollment not found' });
    if (!['admin', 'super_admin'].includes(req.user.role) && enrollment.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const updateData = {};
    if (progressPercentage !== undefined) updateData.progressPercentage = progressPercentage;
    if (isCompleted !== undefined) {
      updateData.isCompleted = isCompleted;
      if (isCompleted) updateData.completedAt = new Date();
    }

    const updatedEnrollment = await prisma.enrollment.update({
      where: { id: req.params.id },
      data: updateData,
    });

    return res.json({ success: true, data: updatedEnrollment });
  } catch (err) {
    console.error('[PUT /api/enrollments/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
