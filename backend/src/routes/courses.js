const router = require('express').Router();

const prisma = require('../lib/prisma');
const { authenticate } = require('../lib/auth');
const {
  buildCourseCreateInput,
  buildCourseUpdateInput,
  validateCourseStructure,
} = require('../lib/coursePayload');

function mapCourseSummary(course) {
  return {
    id: course.id,
    title: course.title,
    subtitle: course.subtitle,
    slug: course.slug || course.title.toLowerCase().replace(/\s+/g, '-'),
    instructor: `${course.instructor.firstName} ${course.instructor.lastName}`,
    instructorId: course.instructor.id,
    thumbnail: course.thumbnailURL,
    thumbnailMeta: course.thumbnailMeta,
    price: course.price,
    originalPrice: course.originalPrice || course.price * 2,
    rating: course.rating || 4.7,
    reviews: course.reviewCount || 0,
    students: course._count.enrollments,
    duration: course.totalDuration || `${Math.max(course._count.lessons, 1)} lessons`,
    lessons: course._count.lessons,
    level: course.level || 'All Levels',
    language: course.language || 'English',
    category: course.category || 'Development',
    tags: course.tags || [],
    description: course.description,
    whatYouLearn: course.whatYouLearn || [],
    requirements: course.requirements || [],
    curriculum: course.curriculum || [],
    promoVideoURL: course.promoVideoURL,
    isPublished: course.isPublished,
    approvalStatus: (course.approvalStatus || 'APPROVED').toLowerCase(),
    createdAt: course.createdAt,
  };
}

function mapLessonDetail(lesson) {
  return {
    id: lesson.id,
    title: lesson.title,
    description: lesson.description,
    duration: lesson.duration ? `${Math.floor(lesson.duration / 60)}:${String(lesson.duration % 60).padStart(2, '0')}` : '0:00',
    durationSeconds: lesson.duration,
    type: lesson.contentType.toLowerCase(),
    free: lesson.orderIndex <= 1,
    orderIndex: lesson.orderIndex,
    hasVideo: Boolean(lesson.videoURL),
    hasClassNotes: Boolean(lesson.mediaURL || lesson.markdownContent),
  };
}

async function ensureCourseOwnership(courseId, user) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: { lessons: { orderBy: { orderIndex: 'asc' } } },
  });

  if (!course) return { error: { status: 404, message: 'Course not found' } };
  if (!['admin', 'super_admin'].includes(user.role) && course.instructorId !== user.id) {
    return { error: { status: 403, message: 'Forbidden' } };
  }

  return { course };
}

// GET /api/courses — public list
router.get('/', async (req, res) => {
  const { page = 1, limit = 20, search, category, level, language } = req.query;
  const skip = (Number(page) - 1) * Number(limit);
  const where = { isPublished: true, approvalStatus: 'APPROVED' };

  if (search) where.OR = [
    { title: { contains: search, mode: 'insensitive' } },
    { subtitle: { contains: search, mode: 'insensitive' } },
    { description: { contains: search, mode: 'insensitive' } },
  ];
  if (category) where.category = category;
  if (level) where.level = level;
  if (language) where.language = language;

  try {
    const [courses, total] = await prisma.$transaction([
      prisma.course.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          instructor: { select: { id: true, firstName: true, lastName: true, avatarURL: true } },
          _count: { select: { lessons: true, enrollments: true } },
        },
      }),
      prisma.course.count({ where }),
    ]);

    return res.json({
      success: true,
      data: courses.map(mapCourseSummary),
      meta: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / Number(limit)) },
    });
  } catch (err) {
    console.error('[GET /api/courses]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// POST /api/courses — create course (instructor/admin)
router.post('/', authenticate(['instructor', 'admin', 'super_admin']), async (req, res) => {
  try {
    const { courseData, lessons, isPublished } = buildCourseCreateInput(req.body, req.user.id);

    if (!courseData.title || !courseData.description) {
      return res.status(400).json({ success: false, message: 'Title and description are required' });
    }

    const structureErrors = validateCourseStructure(lessons, { publishing: isPublished });
    if (structureErrors.length) {
      return res.status(400).json({ success: false, message: 'Course content validation failed', errors: structureErrors });
    }

    const isInstructor = req.user.role === 'instructor';
    const requestedPublish = isPublished === true;
    const approvalStatus = isInstructor && requestedPublish ? 'PENDING' : 'APPROVED';
    const effectivePublished = requestedPublish && !isInstructor;

    const course = await prisma.course.create({
      data: {
        ...courseData,
        approvalStatus,
        isPublished: effectivePublished,
        lessons: {
          create: lessons.map(lesson => ({
            title: lesson.title,
            description: lesson.description,
            duration: lesson.duration,
            contentType: lesson.contentType,
            content: lesson.content,
            videoURL: lesson.videoURL,
            videoMeta: lesson.videoMeta,
            mediaURL: lesson.mediaURL,
            mediaMeta: lesson.mediaMeta,
            markdownContent: lesson.markdownContent,
            orderIndex: lesson.orderIndex,
            isPublished: true,
          })),
        },
      },
      include: {
        instructor: { select: { id: true, firstName: true, lastName: true } },
        lessons: { orderBy: { orderIndex: 'asc' } },
        _count: { select: { lessons: true, enrollments: true } },
      },
    });

    return res.status(201).json({
      success: true,
      message: course.approvalStatus === 'PENDING'
        ? 'Course submitted for Super Admin approval'
        : course.isPublished
        ? 'Course created and published'
        : 'Course draft created',
      data: {
        ...mapCourseSummary(course),
        lessons: course.lessons.map(mapLessonDetail),
      },
    });
  } catch (err) {
    console.error('[POST /api/courses]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// POST /api/courses/:id/publish — validate and publish course
router.post('/:id/publish', authenticate(['instructor', 'admin', 'super_admin']), async (req, res) => {
  try {
    const { course, error } = await ensureCourseOwnership(req.params.id, req.user);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const lessons = course.lessons.map(lesson => ({
      title: lesson.title,
      contentType: lesson.contentType,
      videoURL: lesson.videoURL,
      mediaURL: lesson.mediaURL,
      markdownContent: lesson.markdownContent,
    }));

    const structureErrors = validateCourseStructure(lessons, { publishing: true });
    if (structureErrors.length) {
      return res.status(400).json({ success: false, message: 'Course cannot be published yet', errors: structureErrors });
    }

    const requestedByInstructor = req.user.role === 'instructor';
    const published = await prisma.course.update({
      where: { id: req.params.id },
      data: requestedByInstructor
        ? { approvalStatus: 'PENDING', isPublished: false }
        : { approvalStatus: 'APPROVED', isPublished: true, approvedAt: new Date(), approvedById: req.user.id },
    });

    return res.json({
      success: true,
      message: requestedByInstructor ? 'Course submitted for Super Admin approval' : 'Course published successfully',
      data: published,
    });
  } catch (err) {
    console.error('[POST /api/courses/:id/publish]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/courses/:id — single course detail
router.get('/:id', async (req, res) => {
  try {
    const course = await prisma.course.findUnique({
      where: { id: req.params.id },
      include: {
        instructor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarURL: true,
            bio: true,
            headline: true,
            location: true,
            website: true,
            institution: true,
            graduation: true,
            company: true,
            expertise: true,
          },
        },
        lessons: { orderBy: { orderIndex: 'asc' } },
        _count: { select: { enrollments: true } },
      },
    });

    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
    if (!course.isPublished || course.approvalStatus !== 'APPROVED') return res.status(404).json({ success: false, message: 'Course not found' });

    return res.json({
      success: true,
      data: {
        id: course.id,
        title: course.title,
        subtitle: course.subtitle,
        slug: course.slug || course.title.toLowerCase().replace(/\s+/g, '-'),
        instructor: `${course.instructor.firstName} ${course.instructor.lastName}`,
        instructorId: course.instructor.id,
        instructorBio: course.instructor.bio,
        instructorProfile: {
          id: course.instructor.id,
          name: `${course.instructor.firstName} ${course.instructor.lastName}`.trim(),
          avatar: course.instructor.avatarURL,
          bio: course.instructor.bio,
          headline: course.instructor.headline,
          location: course.instructor.location,
          website: course.instructor.website,
          institution: course.instructor.institution,
          graduation: course.instructor.graduation,
          company: course.instructor.company,
          expertise: course.instructor.expertise || [],
        },
        thumbnail: course.thumbnailURL,
        thumbnailMeta: course.thumbnailMeta,
        promoVideoURL: course.promoVideoURL,
        price: course.price,
        originalPrice: course.originalPrice || course.price * 2,
        rating: course.rating || 4.7,
        reviews: course.reviewCount || 0,
        students: course._count.enrollments,
        duration: course.totalDuration || `${Math.max(course.lessons.length, 1)} lessons`,
        lessonsCount: course.lessons.length,
        level: course.level || 'All Levels',
        language: course.language || 'English',
        category: course.category || 'Development',
        tags: course.tags || [],
        description: course.description,
        whatYouLearn: course.whatYouLearn || [],
        requirements: course.requirements || [],
        curriculum: course.curriculum || [],
        approvalStatus: (course.approvalStatus || 'APPROVED').toLowerCase(),
        lessons: course.lessons.map(mapLessonDetail),
        createdAt: course.createdAt,
      },
    });
  } catch (err) {
    console.error('[GET /api/courses/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PUT /api/courses/:id — update course (owner/admin)
router.put('/:id', authenticate(['instructor', 'admin', 'super_admin']), async (req, res) => {
  try {
    const { course, error } = await ensureCourseOwnership(req.params.id, req.user);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const updateData = buildCourseUpdateInput(req.body);
    const requestedPublish = updateData.isPublished === true;
    const requestedByInstructor = req.user.role === 'instructor';
    if (requestedPublish && requestedByInstructor) {
      updateData.isPublished = false;
      updateData.approvalStatus = 'PENDING';
      updateData.approvedAt = null;
      updateData.approvedById = null;
    } else if (requestedPublish && ['admin', 'super_admin'].includes(req.user.role)) {
      updateData.approvalStatus = 'APPROVED';
      updateData.approvedAt = new Date();
      updateData.approvedById = req.user.id;
    }
    const normalizedLessons = updateData._normalizedLessons || null;
    delete updateData._normalizedLessons;

    const publishing = updateData.isPublished === true || course.isPublished === true;
    if (normalizedLessons) {
      const structureErrors = validateCourseStructure(normalizedLessons, { publishing });
      if (structureErrors.length) {
        return res.status(400).json({ success: false, message: 'Course content validation failed', errors: structureErrors });
      }
    }

    const updated = await prisma.$transaction(async tx => {
      const nextCourse = await tx.course.update({
        where: { id: req.params.id },
        data: updateData,
      });

      if (normalizedLessons) {
        // The builder submits a full curriculum snapshot, so we replace the lesson tree atomically.
        await tx.lesson.deleteMany({ where: { courseId: req.params.id } });
        if (normalizedLessons.length) {
          await tx.lesson.createMany({
            data: normalizedLessons.map(lesson => ({
              courseId: req.params.id,
              title: lesson.title,
              description: lesson.description,
              duration: lesson.duration,
              contentType: lesson.contentType,
              content: lesson.content,
              videoURL: lesson.videoURL,
              videoMeta: lesson.videoMeta,
              mediaURL: lesson.mediaURL,
              mediaMeta: lesson.mediaMeta,
              markdownContent: lesson.markdownContent,
              orderIndex: lesson.orderIndex,
              isPublished: true,
            })),
          });
        }
      }

      return tx.course.findUnique({
        where: { id: nextCourse.id },
        include: {
          instructor: { select: { id: true, firstName: true, lastName: true } },
          lessons: { orderBy: { orderIndex: 'asc' } },
          _count: { select: { lessons: true, enrollments: true } },
        },
      });
    });

    return res.json({
      success: true,
      message: 'Course updated',
      data: {
        ...mapCourseSummary(updated),
        lessons: updated.lessons.map(mapLessonDetail),
      },
    });
  } catch (err) {
    console.error('[PUT /api/courses/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// DELETE /api/courses/:id — admin only
router.delete('/:id', authenticate(['admin', 'super_admin']), async (req, res) => {
  try {
    await prisma.course.delete({ where: { id: req.params.id } });
    return res.json({ success: true, message: 'Course deleted' });
  } catch (err) {
    console.error('[DELETE /api/courses/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
