const router = require('express').Router();

const prisma = require('../lib/prisma');
const { authenticate } = require('../lib/auth');

router.use(authenticate(['instructor', 'admin', 'super_admin']));

function buildMonthlyRevenue(items) {
  const formatter = new Intl.DateTimeFormat('en', { month: 'short' });
  const months = new Map();

  for (let i = 5; i >= 0; i -= 1) {
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    months.set(`${date.getFullYear()}-${date.getMonth()}`, { month: formatter.format(date), rev: 0 });
  }

  items.forEach(item => {
    if (!item.payment?.paidAt) return;
    const paidAt = new Date(item.payment.paidAt);
    const key = `${paidAt.getFullYear()}-${paidAt.getMonth()}`;
    if (!months.has(key)) return;
    months.get(key).rev += Number(item.price || 0);
  });

  return Array.from(months.values());
}

// GET /api/instructor/analytics — dashboard metrics for instructors
router.get('/analytics', async (req, res) => {
  try {
    const courses = await prisma.course.findMany({
      where: { instructorId: req.user.id },
      include: {
        enrollments: true,
        paymentItems: {
          where: { payment: { status: 'PAID' } },
          include: { payment: { select: { paidAt: true } } },
        },
      },
    });

    const paymentItems = courses.flatMap(course => course.paymentItems);
    const totalRevenue = paymentItems.reduce((sum, item) => sum + Number(item.price || 0), 0);
    const coursesSold = paymentItems.length;
    const activeStudents = new Set(courses.flatMap(course => course.enrollments.map(enrollment => enrollment.userId))).size;

    return res.status(200).json({
      success: true,
      data: {
        totalRevenue,
        coursesSold,
        activeStudents,
        courseRating: 4.8,
        MONTHLY_REVENUE: buildMonthlyRevenue(paymentItems),
      },
    });
  } catch (err) {
    console.error('[GET /api/instructor/analytics]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/instructor/courses — instructor-managed course list
router.get('/courses', async (req, res) => {
  try {
    const courses = await prisma.course.findMany({
      where: { instructorId: req.user.id },
      include: {
        _count: { select: { lessons: true, enrollments: true } },
        paymentItems: {
          where: { payment: { status: 'PAID' } },
          select: { price: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({
      success: true,
      data: courses.map(course => ({
        id: course.id,
        title: course.title,
        subtitle: course.subtitle,
        thumbnail: course.thumbnailURL,
        price: course.price,
        isPublished: course.isPublished,
        approvalStatus: (course.approvalStatus || 'APPROVED').toLowerCase(),
        lessons: course._count.lessons,
        students: course._count.enrollments,
        revenue: course.paymentItems.reduce((sum, item) => sum + Number(item.price || 0), 0),
        updatedAt: course.updatedAt,
      })),
    });
  } catch (err) {
    console.error('[GET /api/instructor/courses]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/instructor/courses/:id — full editing payload for a managed course
router.get('/courses/:id', async (req, res) => {
  try {
    const course = await prisma.course.findUnique({
      where: { id: req.params.id },
      include: {
        lessons: { orderBy: { orderIndex: 'asc' } },
      },
    });

    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
    if (!['admin', 'super_admin'].includes(req.user.role) && course.instructorId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    return res.json({
      success: true,
      data: {
        id: course.id,
        title: course.title,
        subtitle: course.subtitle,
        description: course.description,
        category: course.category,
        level: course.level,
        language: course.language,
        whatYouLearn: course.whatYouLearn,
        requirements: course.requirements,
        price: course.price,
        originalPrice: course.originalPrice,
        thumbnailURL: course.thumbnailURL,
        thumbnailMeta: course.thumbnailMeta,
        promoVideoURL: course.promoVideoURL,
        isPublished: course.isPublished,
        sections: course.curriculum,
        lessons: course.lessons,
      },
    });
  } catch (err) {
    console.error('[GET /api/instructor/courses/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
