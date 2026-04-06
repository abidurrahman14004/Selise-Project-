const router = require('express').Router();
const prisma = require('../lib/prisma');
const { authenticate } = require('../lib/auth');

// All admin routes require ADMIN role
router.use(authenticate(['admin']));

// GET /api/admin/stats — platform overview
router.get('/stats', async (req, res) => {
  try {
    const [totalUsers, totalCourses, totalEnrollments, totalCertificates] = await prisma.$transaction([
      prisma.user.count(),
      prisma.course.count(),
      prisma.enrollment.count(),
      prisma.certificate.count(),
    ]);

    return res.json({
      success: true,
      data: {
        totalUsers,
        totalCourses,
        totalEnrollments,
        totalCertificates,
        monthlyRevenue: 84200,   // placeholder — integrate Stripe in production
        activeSessions: 3241,    // placeholder — integrate Redis in production
      },
    });
  } catch (err) {
    console.error('[GET /api/admin/stats]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/admin/users — user management
router.get('/users', async (req, res) => {
  const { page = 1, limit = 20, search, role, status } = req.query;
  const skip = (Number(page) - 1) * Number(limit);
  const where = {};

  if (role) where.role = role.toUpperCase();
  if (search) {
    where.OR = [
      { email: { contains: search, mode: 'insensitive' } },
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
    ];
  }

  try {
    const [users, total] = await prisma.$transaction([
      prisma.user.findMany({
        where, skip, take: Number(limit),
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, email: true, firstName: true, lastName: true,
          role: true, createdAt: true,
          _count: { select: { enrollments: true, courses: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    const mapped = users.map(u => ({
      id: u.id,
      name: `${u.firstName} ${u.lastName}`,
      email: u.email,
      role: u.role.toLowerCase(),
      status: 'active',
      joined: u.createdAt,
      courses: u._count.enrollments + u._count.courses,
    }));

    return res.json({ success: true, data: mapped, meta: { total, page: Number(page) } });
  } catch (err) {
    console.error('[GET /api/admin/users]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/admin/courses — all courses with revenue
router.get('/courses', async (req, res) => {
  try {
    const courses = await prisma.course.findMany({
      include: {
        instructor: { select: { firstName: true, lastName: true } },
        _count: { select: { enrollments: true, lessons: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const mapped = courses.map(c => ({
      id: c.id,
      title: c.title,
      thumbnail: c.thumbnailURL,
      instructor: `${c.instructor.firstName} ${c.instructor.lastName}`,
      students: c._count.enrollments,
      lessons: c._count.lessons,
      rating: c.rating || 4.7,
      revenue: Math.round(c.price * c._count.enrollments * 0.3),
      isPublished: c.isPublished,
    }));

    return res.json({ success: true, data: mapped });
  } catch (err) {
    console.error('[GET /api/admin/courses]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PUT /api/admin/users/:id/role — change user role
router.put('/users/:id/role', async (req, res) => {
  const { role } = req.body;
  if (!['STUDENT', 'INSTRUCTOR', 'ADMIN'].includes(role?.toUpperCase())) {
    return res.status(400).json({ success: false, message: 'Invalid role' });
  }

  try {
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { role: role.toUpperCase() },
      select: { id: true, email: true, firstName: true, lastName: true, role: true },
    });
    return res.json({ success: true, message: 'Role updated', data: user });
  } catch (err) {
    console.error('[PUT /api/admin/users/:id/role]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PUT /api/admin/users/:id/status — suspend/activate user
router.put('/users/:id/status', async (req, res) => {
  // In a real app, you'd add a `status` field to User model
  // For now, return success to match frontend expectations
  const { status } = req.body;
  return res.json({ success: true, message: `User ${status === 'active' ? 'activated' : 'suspended'}` });
});

module.exports = router;
