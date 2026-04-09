const router = require('express').Router();
const bcrypt = require('bcryptjs');
const prisma = require('../lib/prisma');
const { authenticate } = require('../lib/auth');

// GET /api/users — admin only, paginated + search
router.get('/', authenticate(['admin', 'super_admin']), async (req, res) => {
  const { page = 1, limit = 20, role, search } = req.query;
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
          role: true, avatarURL: true, bio: true, headline: true, location: true,
          institution: true, graduation: true, company: true, expertise: true,
          profileCompleted: true, createdAt: true,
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
      avatar: u.avatarURL,
      bio: u.bio,
      headline: u.headline,
      location: u.location,
      institution: u.institution,
      graduation: u.graduation,
      company: u.company,
      expertise: u.expertise || [],
      profileCompleted: Boolean(u.profileCompleted),
      joined: u.createdAt,
      courses: u._count.courses + u._count.enrollments,
      status: 'active',
    }));

    return res.json({
      success: true,
      data: mapped,
      meta: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / Number(limit)) },
    });
  } catch (err) {
    console.error('[GET /api/users]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/users/:id — self or admin
router.get('/:id', authenticate(), async (req, res) => {
  const { id } = req.params;
  if (req.user.id !== id && !['admin', 'super_admin'].includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Forbidden' });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true, email: true, firstName: true, lastName: true,
        role: true, bio: true, headline: true, location: true, website: true,
        institution: true, graduation: true, company: true, expertise: true,
        profileCompleted: true, avatarURL: true, createdAt: true,
        _count: { select: { enrollments: true, courses: true, certificates: true } },
      },
    });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    return res.json({
      success: true,
      data: {
        id: user.id,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        role: user.role.toLowerCase(),
        bio: user.bio,
        headline: user.headline,
        location: user.location,
        website: user.website,
        institution: user.institution,
        graduation: user.graduation,
        company: user.company,
        expertise: user.expertise || [],
        profileCompleted: Boolean(user.profileCompleted),
        avatar: user.avatarURL,
        stats: user._count,
      },
    });
  } catch (err) {
    console.error('[GET /api/users/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PUT /api/users/:id — update profile (self or admin)
router.put('/:id', authenticate(), async (req, res) => {
  const { id } = req.params;
  if (req.user.id !== id && !['admin', 'super_admin'].includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Forbidden' });
  }

  const {
    name,
    bio,
    avatarURL,
    password,
    role,
    headline,
    location,
    website,
    institution,
    graduation,
    company,
    expertise,
    profileCompleted,
  } = req.body;
  const updateData = {};

  if (name) {
    const parts = name.split(' ');
    updateData.firstName = parts[0];
    updateData.lastName = parts.slice(1).join(' ') || '';
  }
  if (bio !== undefined) updateData.bio = bio;
  if (headline !== undefined) updateData.headline = headline;
  if (location !== undefined) updateData.location = location;
  if (website !== undefined) updateData.website = website;
  if (institution !== undefined) updateData.institution = institution;
  if (graduation !== undefined) updateData.graduation = graduation;
  if (company !== undefined) updateData.company = company;
  if (Array.isArray(expertise)) updateData.expertise = expertise.filter(Boolean);
  if (profileCompleted !== undefined) updateData.profileCompleted = Boolean(profileCompleted);
  if (avatarURL) updateData.avatarURL = avatarURL;
  if (password) updateData.passwordHash = await bcrypt.hash(password, 12);
  if (role && ['admin', 'super_admin'].includes(req.user.role)) updateData.role = role.toUpperCase();

  try {
    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        bio: true,
        headline: true,
        location: true,
        website: true,
        institution: true,
        graduation: true,
        company: true,
        expertise: true,
        profileCompleted: true,
        avatarURL: true,
      },
    });

    return res.json({
      success: true,
      message: 'Profile updated',
      data: {
        id: user.id,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        role: user.role.toLowerCase(),
        bio: user.bio,
        headline: user.headline,
        location: user.location,
        website: user.website,
        institution: user.institution,
        graduation: user.graduation,
        company: user.company,
        expertise: user.expertise || [],
        profileCompleted: Boolean(user.profileCompleted),
        avatar: user.avatarURL,
      },
    });
  } catch (err) {
    console.error('[PUT /api/users/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// DELETE /api/users/:id — admin only
router.delete('/:id', authenticate(['admin', 'super_admin']), async (req, res) => {
  try {
    await prisma.user.delete({ where: { id: req.params.id } });
    return res.json({ success: true, message: 'User deleted' });
  } catch (err) {
    console.error('[DELETE /api/users/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
