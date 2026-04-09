const router = require('express').Router();
const bcrypt = require('bcryptjs');
const prisma = require('../lib/prisma');
const { signToken, authenticate } = require('../lib/auth');
const { OAuth2Client } = require('google-auth-library');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

function normalizeAuthRole(role) {
  const normalizedRole = String(role || 'student').toLowerCase();
  if (normalizedRole === 'admin') return 'SUPER_ADMIN';
  if (normalizedRole === 'super_admin') return 'SUPER_ADMIN';
  if (normalizedRole === 'instructor') return 'INSTRUCTOR';
  return 'STUDENT';
}

function isProfileCompletionRequired(dbRole) {
  return dbRole === 'INSTRUCTOR';
}

function mapUserForClient(user) {
  return {
    id: user.id,
    name: `${user.firstName} ${user.lastName}`.trim(),
    email: user.email,
    role: user.role.toLowerCase(),
    avatar: user.avatarURL,
    bio: user.bio,
    headline: user.headline,
    location: user.location,
    website: user.website,
    institution: user.institution,
    graduation: user.graduation,
    company: user.company,
    expertise: user.expertise || [],
    profileCompleted: Boolean(user.profileCompleted),
    enrolledCourses: user.enrollments ? user.enrollments.map(enrollment => enrollment.courseId) : [],
    courses: user.courses ? user.courses.map(course => course.id) : [],
  };
}

// POST /api/auth/google
router.post('/google', async (req, res) => {
  const { credential, role } = req.body;
  
  if (!credential) {
    return res.status(400).json({ success: false, message: 'Missing Google credential' });
  }

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    
    const payload = ticket.getPayload();
    const email = payload.email.toLowerCase();
    const firstName = payload.given_name || '';
    const lastName = payload.family_name || 'User';
    const dbRole = normalizeAuthRole(role);

    let user = await prisma.user.findUnique({
      where: { role_email: { role: dbRole, email } },
      include: {
        enrollments: { select: { courseId: true } },
        courses: { select: { id: true } },
      },
    });

    // If user doesn't exist, create them with the default learner role.
    // Existing accounts always keep the role stored in the database.
    if (!user) {
      const passwordHash = await bcrypt.hash(Math.random().toString(36).slice(-8), 12);

      user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          firstName,
          lastName,
          role: dbRole,
          profileCompleted: !isProfileCompletionRequired(dbRole),
        },
        include: {
          enrollments: { select: { courseId: true } },
          courses: { select: { id: true } },
        },
      });
    }

    const token = signToken({ id: user.id, email: user.email, role: user.role.toLowerCase() });

    const userData = mapUserForClient(user);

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
    const dbRole = normalizeAuthRole(role);
    const normalizedEmail = email.toLowerCase();
    const exists = await prisma.user.findUnique({
      where: { role_email: { role: dbRole, email: normalizedEmail } },
    });
    if (exists) return res.status(409).json({ success: false, message: 'Email already registered' });

    const passwordHash = await bcrypt.hash(password, 12);
    const profileCompleted = !isProfileCompletionRequired(dbRole);

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        firstName,
        lastName,
        role: dbRole,
        profileCompleted,
      },
      select: { id: true, email: true, firstName: true, lastName: true, role: true, createdAt: true },
    });

    const token = signToken({ id: user.id, email: user.email, role: user.role.toLowerCase() });

    // Return shape the frontend expects
    const userData = {
      id: user.id,
      name: `${user.firstName} ${user.lastName}`.trim(),
      email: user.email,
      role: user.role.toLowerCase(),
      avatar: null,
      bio: null,
      headline: null,
      location: null,
      website: null,
      institution: null,
      graduation: null,
      company: null,
      expertise: [],
      profileCompleted,
      enrolledCourses: [],
      courses: [],
    };

    return res.status(201).json({ success: true, data: { user: userData, token } });
  } catch (err) {
    console.error('[POST /api/auth/register]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password, role } = req.body;

  if (!email || !password || !role) {
    return res.status(400).json({ success: false, message: 'Email, password, and account type are required' });
  }

  try {
    const dbRole = normalizeAuthRole(role);
    const user = await prisma.user.findUnique({
      where: { role_email: { role: dbRole, email: email.toLowerCase() } },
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
    const userData = mapUserForClient(user);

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
        ...mapUserForClient(user),
        stats: user._count,
      },
    });
  } catch (err) {
    console.error('[GET /api/auth/me]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
