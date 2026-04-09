const router = require('express').Router();
const prisma = require('../lib/prisma');
const { authenticate } = require('../lib/auth');

// POST /api/certificates/generate — generate certificate for completed course
router.post('/generate', authenticate(), async (req, res) => {
  const { courseId } = req.body;
  if (!courseId) return res.status(400).json({ success: false, message: 'courseId required' });

  try {
    // Check enrollment is completed
    const enrollment = await prisma.enrollment.findFirst({
      where: { userId: req.user.id, courseId, isCompleted: true },
    });
    if (!enrollment) {
      return res.status(403).json({ success: false, message: 'Course not completed yet' });
    }

    // Check if certificate already exists
    let certificate = await prisma.certificate.findFirst({
      where: { userId: req.user.id, courseId },
    });

    if (!certificate) {
      certificate = await prisma.certificate.create({
        data: { userId: req.user.id, courseId },
      });
    }

    return res.json({ success: true, data: certificate });
  } catch (err) {
    console.error('[POST /api/certificates/generate]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/certificates — list user's certificates
router.get('/', authenticate(), async (req, res) => {
  try {
    const certificates = await prisma.certificate.findMany({
      where: { userId: req.user.id },
      include: {
        course: {
          select: { id: true, title: true, thumbnailURL: true },
          include: { instructor: { select: { firstName: true, lastName: true } } },
        },
      },
      orderBy: { issueDate: 'desc' },
    });

    const mapped = certificates.map(c => ({
      id: c.id,
      verificationUUID: c.verificationUUID,
      issueDate: c.issueDate,
      courseId: c.course.id,
      course: {
        id: c.course.id,
        title: c.course.title,
        thumbnail: c.course.thumbnailURL,
        instructor: `${c.course.instructor.firstName} ${c.course.instructor.lastName}`,
      },
    }));

    return res.json({ success: true, data: mapped });
  } catch (err) {
    console.error('[GET /api/certificates]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/certificates/:id — single certificate
router.get('/:id', async (req, res) => {
  try {
    const certificate = await prisma.certificate.findUnique({
      where: { id: req.params.id },
      include: {
        user: { select: { firstName: true, lastName: true, email: true } },
        course: {
          select: {
            id: true,
            title: true,
            thumbnailURL: true,
            totalDuration: true,
            instructor: { select: { firstName: true, lastName: true } },
            _count: { select: { lessons: true } },
          },
        },
      },
    });

    if (!certificate) return res.status(404).json({ success: false, message: 'Certificate not found' });

    return res.json({
      success: true,
      data: {
        id: certificate.id,
        verificationUUID: certificate.verificationUUID,
        issueDate: certificate.issueDate,
        courseId: certificate.course.id,
        courseDuration: certificate.course.totalDuration,
        lessonsCount: certificate.course._count.lessons,
        studentName: `${certificate.user.firstName} ${certificate.user.lastName}`,
        studentEmail: certificate.user.email,
        courseTitle: certificate.course.title,
        instructor: `${certificate.course.instructor.firstName} ${certificate.course.instructor.lastName}`,
      },
    });
  } catch (err) {
    console.error('[GET /api/certificates/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/certificates/verify/:uuid — public verification
router.get('/verify/:uuid', async (req, res) => {
  try {
    const certificate = await prisma.certificate.findUnique({
      where: { verificationUUID: req.params.uuid },
      include: {
        user: { select: { firstName: true, lastName: true } },
        course: { select: { title: true } },
      },
    });

    if (!certificate) return res.status(404).json({ success: false, message: 'Certificate not found' });

    return res.json({
      success: true,
      valid: true,
      data: {
        studentName: `${certificate.user.firstName} ${certificate.user.lastName}`,
        courseTitle: certificate.course.title,
        issueDate: certificate.issueDate,
      },
    });
  } catch (err) {
    console.error('[GET /api/certificates/verify/:uuid]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
