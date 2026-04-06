const router = require('express').Router();
const bcrypt = require('bcryptjs');
const prisma = require('../lib/prisma');
const { signToken, authenticate } = require('../lib/auth');

// POST /api/auth/google (Mock Google Auth for demonstration)
router.post('/google', async (req, res) => {
  const { email, name, googleId } = req.body;
  
  if (!email || !name) {
    return res.status(400).json({ success: false, message: 'Google data missing email or name' });
  }

  try {
    let user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        enrollments: { select: { courseId: true } },
        courses: { select: { id: true } },
      },
    });

    // If user doesn't exist, create them
    if (!user) {
      // Create random password hash for Google user
      const passwordHash = await bcrypt.hash(Math.random().toString(36).slice(-8), 12);
      
      const [firstName, ...lastNames] = name.split(' ');
      const lastName = lastNames.join(' ') || 'User';

      user = await prisma.user.create({
        data: {
          email: email.toLowerCase(),
          passwordHash, // Random pass since they use Google
          firstName,
           lastName,
          role: 'STUDENT', // Default role
        },
        include: {
          enrollments: { select: { courseId: true } },
          courses: { select: { id: true } },
        },
      });
    }

    const token = signToken({ id: user.id, email: user.email, role: user.role.toLowerCase() });

    const userData = {
      id: user.id,
      name: `${user.firstName} ${user.lastName}`,
      email: user.email,
      role: user.role.toLowerCase(),
      avatar: user.avatarURL,
      enrolledCourses: user.enrollments ? user.enrollments.map(e => e.courseId) : [],
      courses: user.courses ? user.courses.map(c => c.id) : [],
    };

    return res.status(200).json({ success: true, data: { user: userData, token } });
  } catch (err) {
    console.error('[POST /api/auth/google]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { email, password, firstName, lastName, role } = req.body;

  if (!email || !password || !firstName || !lastName) {
    return res.status(400).json({ success: false, message: 'All fields are required' });
  }

  try {
    const exists = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (exists) return res.status(409).json({ success: false, message: 'Email already registered' });

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        firstName,
        lastName,
        role: role === 'instructor' ? 'INSTRUCTOR' : 'STUDENT',
      },
      select: { id: true, email: true, firstName: true, lastName: true, role: true, createdAt: true },
    });

    const token = signToken({ id: user.id, email: user.email, role: user.role.toLowerCase() });

    // Return shape the frontend expects
    const userData = {
      id: user.id,
      name: `${user.firstName} ${user.lastName}`,
      email: user.email,
      role: user.role.toLowerCase(),
      avatar: null,
      enrolledCourses: [],
    };

    return res.status(201).json({ success: true, data: { user: userData, token } });
  } catch (err) {
    console.error('[POST /api/auth/register]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password required' });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        enrollments: { select: { courseId: true } },
        courses: { select: { id: true } },
      },
    });

    if (!user) return res.status(401).json({ success: false, error: 'Invalid email or password.' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ success: false, error: 'Invalid email or password.' });

    const token = signToken({ id: user.id, email: user.email, role: user.role.toLowerCase() });

    // Match frontend shape exactly
    const userData = {
      id: user.id,
      name: `${user.firstName} ${user.lastName}`,
      email: user.email,
      role: user.role.toLowerCase(),
      avatar: user.avatarURL,
      enrolledCourses: user.enrollments.map(e => e.courseId),
      courses: user.courses.map(c => c.id),
    };

    return res.status(200).json({ success: true, data: { user: userData, token } });
  } catch (err) {
    console.error('[POST /api/auth/login]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/auth/me
router.get('/me', authenticate(), async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        enrollments: { select: { courseId: true } },
        courses: { select: { id: true } },
        _count: { select: { enrollments: true, courses: true, certificates: true } },
      },
    });

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    return res.status(200).json({
      success: true,
      data: {
        id: user.id,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        role: user.role.toLowerCase(),
        bio: user.bio,
        avatar: user.avatarURL,
        enrolledCourses: user.enrollments.map(e => e.courseId),
        courses: user.courses.map(c => c.id),
        stats: user._count,
      },
    });
  } catch (err) {
    console.error('[GET /api/auth/me]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
