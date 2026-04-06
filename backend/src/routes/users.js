const router = require('express').Router();
const bcrypt = require('bcryptjs');
const prisma = require('../lib/prisma');
const { authenticate } = require('../lib/auth');

// GET /api/users — admin only, paginated + search
router.get('/', authenticate(['admin']), async (req, res) => {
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
          role: true, avatarURL: true, bio: true, createdAt: true,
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
  if (req.user.id !== id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Forbidden' });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true, email: true, firstName: true, lastName: true,
        role: true, bio: true, avatarURL: true, createdAt: true,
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
  if (req.user.id !== id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Forbidden' });
  }

  const { name, bio, avatarURL, password, role } = req.body;
  const updateData = {};

  if (name) {
    const parts = name.split(' ');
    updateData.firstName = parts[0];
    updateData.lastName = parts.slice(1).join(' ') || '';
  }
  if (bio !== undefined) updateData.bio = bio;
  if (avatarURL) updateData.avatarURL = avatarURL;
  if (password) updateData.passwordHash = await bcrypt.hash(password, 12);
  if (role && req.user.role === 'admin') updateData.role = role.toUpperCase();

  try {
    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: { id: true, email: true, firstName: true, lastName: true, role: true, bio: true, avatarURL: true },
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
        avatar: user.avatarURL,
      },
    });
  } catch (err) {
    console.error('[PUT /api/users/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// DELETE /api/users/:id — admin only
router.delete('/:id', authenticate(['admin']), async (req, res) => {
  try {
    await prisma.user.delete({ where: { id: req.params.id } });
    return res.json({ success: true, message: 'User deleted' });
  } catch (err) {
    console.error('[DELETE /api/users/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
