const router = require('express').Router();
const prisma = require('../lib/prisma');
const { authenticate } = require('../lib/auth');

// GET /api/courses — public list (matching mockData shape)
router.get('/', async (req, res) => {
  const { page = 1, limit = 20, search, category, level } = req.query;
  const skip = (Number(page) - 1) * Number(limit);
  const where = { isPublished: true };

  if (search) where.title = { contains: search, mode: 'insensitive' };
  if (category) where.category = category;
  if (level) where.level = level;

  try {
    const [courses, total] = await prisma.$transaction([
      prisma.course.findMany({
        where, skip, take: Number(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          instructor: { select: { id: true, firstName: true, lastName: true, avatarURL: true } },
          _count: { select: { lessons: true, enrollments: true } },
          lessons: {
            orderBy: { orderIndex: 'asc' },
            select: { id: true, title: true, duration: true, contentType: true, orderIndex: true },
          },
        },
      }),
      prisma.course.count({ where }),
    ]);

    // Map to frontend-compatible shape
    const mapped = courses.map(c => ({
      id: c.id,
      title: c.title,
      slug: c.slug || c.title.toLowerCase().replace(/\s+/g, '-'),
      instructor: `${c.instructor.firstName} ${c.instructor.lastName}`,
      instructorId: c.instructor.id,
      thumbnail: c.thumbnailURL,
      price: c.price,
      originalPrice: c.originalPrice || c.price * 2,
      rating: c.rating || 4.7,
      reviews: c.reviewCount || 0,
      students: c._count.enrollments,
      duration: c.totalDuration || `${Math.round(c._count.lessons * 0.5)} hours`,
      lessons: c._count.lessons,
      level: c.level || 'All Levels',
      category: c.category || 'Development',
      tags: c.tags || [],
      description: c.description,
      whatYouLearn: c.whatYouLearn || [],
      curriculum: c.curriculum || [],
    }));

    return res.json({
      success: true,
      data: mapped,
      meta: { total, page: Number(page), limit: Number(limit) },
    });
  } catch (err) {
    console.error('[GET /api/courses]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/courses/:id — single course detail
router.get('/:id', async (req, res) => {
  try {
    const course = await prisma.course.findUnique({
      where: { id: req.params.id },
      include: {
        instructor: { select: { id: true, firstName: true, lastName: true, avatarURL: true, bio: true } },
        lessons: { orderBy: { orderIndex: 'asc' } },
        _count: { select: { enrollments: true } },
      },
    });

    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });

    const data = {
      id: course.id,
      title: course.title,
      slug: course.slug || course.title.toLowerCase().replace(/\s+/g, '-'),
      instructor: `${course.instructor.firstName} ${course.instructor.lastName}`,
      instructorId: course.instructor.id,
      instructorBio: course.instructor.bio,
      thumbnail: course.thumbnailURL,
      price: course.price,
      originalPrice: course.originalPrice || course.price * 2,
      rating: course.rating || 4.7,
      reviews: course.reviewCount || 0,
      students: course._count.enrollments,
      duration: course.totalDuration || `${Math.round(course.lessons.length * 0.5)} hours`,
      lessonsCount: course.lessons.length,
      level: course.level || 'All Levels',
      category: course.category || 'Development',
      tags: course.tags || [],
      description: course.description,
      whatYouLearn: course.whatYouLearn || [],
      curriculum: course.curriculum || [],
      lessons: course.lessons.map(l => ({
        id: l.id,
        title: l.title,
        duration: l.duration ? `${Math.floor(l.duration / 60)}:${String(l.duration % 60).padStart(2, '0')}` : '0:00',
        type: l.contentType.toLowerCase(),
        free: l.orderIndex <= 2,
        orderIndex: l.orderIndex,
      })),
    };

    return res.json({ success: true, data });
  } catch (err) {
    console.error('[GET /api/courses/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// POST /api/courses — create course (instructor/admin)
router.post('/', authenticate(['instructor', 'admin']), async (req, res) => {
  const { title, description, thumbnailURL, price, category, level, tags, whatYouLearn } = req.body;

  if (!title || !description) {
    return res.status(400).json({ success: false, message: 'Title and description are required' });
  }

  try {
    const course = await prisma.course.create({
      data: {
        title,
        description,
        thumbnailURL: thumbnailURL || null,
        price: price || 0,
        category: category || 'Development',
        level: level || 'All Levels',
        tags: tags || [],
        whatYouLearn: whatYouLearn || [],
        instructorId: req.user.id,
      },
      include: { instructor: { select: { id: true, firstName: true, lastName: true } } },
    });

    return res.status(201).json({ success: true, message: 'Course created', data: course });
  } catch (err) {
    console.error('[POST /api/courses]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PUT /api/courses/:id — update course (owner/admin)
router.put('/:id', authenticate(['instructor', 'admin']), async (req, res) => {
  const { id } = req.params;

  try {
    const existing = await prisma.course.findUnique({ where: { id }, select: { instructorId: true } });
    if (!existing) return res.status(404).json({ success: false, message: 'Course not found' });
    if (req.user.role !== 'admin' && existing.instructorId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const { title, description, thumbnailURL, price, isPublished, category, level, tags, whatYouLearn } = req.body;
    const updateData = {};
    if (title) updateData.title = title;
    if (description) updateData.description = description;
    if (thumbnailURL) updateData.thumbnailURL = thumbnailURL;
    if (price !== undefined) updateData.price = price;
    if (isPublished !== undefined) updateData.isPublished = isPublished;
    if (category) updateData.category = category;
    if (level) updateData.level = level;
    if (tags) updateData.tags = tags;
    if (whatYouLearn) updateData.whatYouLearn = whatYouLearn;

    const course = await prisma.course.update({ where: { id }, data: updateData });
    return res.json({ success: true, message: 'Course updated', data: course });
  } catch (err) {
    console.error('[PUT /api/courses/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// DELETE /api/courses/:id — admin only
router.delete('/:id', authenticate(['admin']), async (req, res) => {
  try {
    await prisma.course.delete({ where: { id: req.params.id } });
    return res.json({ success: true, message: 'Course deleted' });
  } catch (err) {
    console.error('[DELETE /api/courses/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
