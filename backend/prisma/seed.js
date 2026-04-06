const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...\n');

  // ─── Users ────────────────────────────────────────────
  const adminHash = await bcrypt.hash('password123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@lms.com' },
    update: {},
    create: { email: 'admin@lms.com', passwordHash: adminHash, firstName: 'Admin', lastName: 'User', role: 'ADMIN' },
  });

  const instrHash = await bcrypt.hash('password123', 12);
  const instructor = await prisma.user.upsert({
    where: { email: 'instructor@lms.com' },
    update: {},
    create: { email: 'instructor@lms.com', passwordHash: instrHash, firstName: 'Dr. Sarah', lastName: 'Chen', role: 'INSTRUCTOR', bio: 'Senior Software Engineer & Educator | 15+ years experience' },
  });

  const instructor2 = await prisma.user.upsert({
    where: { email: 'marco@lms.com' },
    update: {},
    create: { email: 'marco@lms.com', passwordHash: instrHash, firstName: 'Marco', lastName: 'Rivera', role: 'INSTRUCTOR' },
  });

  const instructor3 = await prisma.user.upsert({
    where: { email: 'james@lms.com' },
    update: {},
    create: { email: 'james@lms.com', passwordHash: instrHash, firstName: 'Prof. James', lastName: 'Okonkwo', role: 'INSTRUCTOR' },
  });

  const studHash = await bcrypt.hash('password123', 12);
  const student = await prisma.user.upsert({
    where: { email: 'student@lms.com' },
    update: {},
    create: { email: 'student@lms.com', passwordHash: studHash, firstName: 'Alex', lastName: 'Johnson', role: 'STUDENT' },
  });

  // ─── Courses (matching mockData.js) ───────────────────
  const coursesData = [
    {
      title: 'Complete React Developer Bootcamp 2025',
      slug: 'complete-react-developer-bootcamp',
      description: 'Master React from scratch to advanced concepts. Build real-world apps with hooks, context, Redux, and more.',
      thumbnailURL: 'https://images.unsplash.com/photo-1633356122102-3fe601e05bd2?w=640&q=80',
      price: 89.99, originalPrice: 199.99, rating: 4.8, reviewCount: 12347,
      totalDuration: '42 hours', level: 'Beginner to Advanced', category: 'Web Development',
      tags: ['React', 'JavaScript', 'Hooks', 'Redux'],
      whatYouLearn: ['Build full-stack React applications', 'Master React Hooks', 'State management with Redux Toolkit', 'React Router for SPA navigation', 'Testing with Jest & React Testing Library', 'Deploy apps to AWS & Vercel'],
      curriculum: [
        { section: 'Getting Started', lessons: [
          { id: 101, title: 'Welcome & Course Overview', duration: '5:30', type: 'video', free: true },
          { id: 102, title: 'Setting Up Your Environment', duration: '12:45', type: 'video', free: true },
          { id: 103, title: 'Your First React App', duration: '18:20', type: 'video', free: false },
        ]},
        { section: 'Core React Concepts', lessons: [
          { id: 104, title: 'JSX Deep Dive', duration: '22:10', type: 'video', free: false },
          { id: 105, title: 'Components & Props', duration: '28:15', type: 'video', free: false },
          { id: 106, title: 'useState Hook', duration: '31:00', type: 'video', free: false },
          { id: 107, title: 'useEffect Hook', duration: '35:45', type: 'video', free: false },
          { id: 108, title: 'Section Quiz', duration: '10 questions', type: 'quiz', free: false },
        ]},
        { section: 'Advanced Patterns', lessons: [
          { id: 109, title: 'Custom Hooks', duration: '24:30', type: 'video', free: false },
          { id: 110, title: 'Context API', duration: '19:55', type: 'video', free: false },
          { id: 111, title: 'Performance Optimization', duration: '27:40', type: 'video', free: false },
        ]},
      ],
      instructorId: instructor.id,
      isPublished: true,
    },
    {
      title: 'Node.js & Express — Backend Mastery',
      slug: 'nodejs-express-backend-mastery',
      description: 'Build scalable backend APIs with Node.js, Express, and MongoDB. JWT auth, file uploads, and deployment.',
      thumbnailURL: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=640&q=80',
      price: 79.99, originalPrice: 179.99, rating: 4.7, reviewCount: 8921,
      totalDuration: '36 hours', level: 'Intermediate', category: 'Backend Development',
      tags: ['Node.js', 'Express', 'REST API', 'MongoDB'],
      whatYouLearn: ['REST API design', 'JWT Authentication', 'MongoDB & Mongoose', 'File uploads with Multer', 'Deploy to Heroku & AWS'],
      curriculum: [
        { section: 'Node.js Fundamentals', lessons: [
          { id: 201, title: 'Node.js Architecture', duration: '14:20', type: 'video', free: true },
          { id: 202, title: 'Modules & NPM', duration: '18:30', type: 'video', free: false },
        ]},
        { section: 'Express Framework', lessons: [
          { id: 203, title: 'Setting Up Express', duration: '20:15', type: 'video', free: false },
          { id: 204, title: 'Middleware', duration: '25:40', type: 'video', free: false },
          { id: 205, title: 'REST API Design', duration: '32:10', type: 'video', free: false },
        ]},
      ],
      instructorId: instructor.id,
      isPublished: true,
    },
    {
      title: 'UI/UX Design Masterclass',
      slug: 'ui-ux-design-masterclass',
      description: 'From wireframes to high-fidelity prototypes. Learn the full UI/UX design process using Figma.',
      thumbnailURL: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=640&q=80',
      price: 69.99, originalPrice: 149.99, rating: 4.9, reviewCount: 6432,
      totalDuration: '28 hours', level: 'All Levels', category: 'Design',
      tags: ['Figma', 'UX', 'Prototyping', 'Design Systems'],
      whatYouLearn: ['User research & personas', 'Wireframing & prototyping', 'Design Systems in Figma', 'Usability testing', 'Portfolio building'],
      curriculum: [
        { section: 'Design Thinking', lessons: [
          { id: 301, title: 'What is UX?', duration: '8:30', type: 'video', free: true },
          { id: 302, title: 'User Research Methods', duration: '22:15', type: 'video', free: false },
        ]},
      ],
      instructorId: instructor2.id,
      isPublished: true,
    },
    {
      title: 'Python for Data Science & ML',
      slug: 'python-data-science-ml',
      description: 'Complete guide to Data Science with Python. Pandas, NumPy, Scikit-learn, TensorFlow, and Keras.',
      thumbnailURL: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=640&q=80',
      price: 99.99, originalPrice: 229.99, rating: 4.6, reviewCount: 15623,
      totalDuration: '55 hours', level: 'Beginner to Advanced', category: 'Data Science',
      tags: ['Python', 'Machine Learning', 'Pandas', 'TensorFlow'],
      whatYouLearn: ['Python programming fundamentals', 'Data manipulation with Pandas', 'ML algorithms', 'Neural networks with TensorFlow', 'Deploy ML models'],
      curriculum: [
        { section: 'Python Basics', lessons: [
          { id: 401, title: 'Python Setup', duration: '10:00', type: 'video', free: true },
          { id: 402, title: 'Data Types & Variables', duration: '18:20', type: 'video', free: false },
        ]},
      ],
      instructorId: instructor3.id,
      isPublished: true,
    },
    {
      title: 'AWS Solutions Architect — Associate',
      slug: 'aws-solutions-architect-associate',
      description: 'Pass the AWS SAA-C03 exam. Comprehensive coverage of all AWS services with hands-on labs.',
      thumbnailURL: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=640&q=80',
      price: 119.99, originalPrice: 269.99, rating: 4.8, reviewCount: 9876,
      totalDuration: '48 hours', level: 'Intermediate', category: 'Cloud Computing',
      tags: ['AWS', 'Cloud', 'EC2', 'S3', 'Lambda'],
      whatYouLearn: ['Core AWS services', 'VPC networking', 'EC2 & Auto Scaling', 'S3 & CloudFront', 'Lambda & serverless', 'IAM & security'],
      curriculum: [
        { section: 'AWS Fundamentals', lessons: [
          { id: 501, title: 'What is Cloud Computing?', duration: '12:00', type: 'video', free: true },
          { id: 502, title: 'AWS Global Infrastructure', duration: '20:30', type: 'video', free: false },
        ]},
      ],
      instructorId: instructor.id,
      isPublished: true,
    },
    {
      title: 'Digital Marketing & SEO 2025',
      slug: 'digital-marketing-seo-2025',
      description: 'Complete digital marketing guide. SEO, Google Ads, Facebook Ads, email marketing, and analytics.',
      thumbnailURL: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=640&q=80',
      price: 59.99, originalPrice: 129.99, rating: 4.5, reviewCount: 4312,
      totalDuration: '22 hours', level: 'Beginner', category: 'Marketing',
      tags: ['SEO', 'Google Ads', 'Social Media', 'Analytics'],
      whatYouLearn: ['SEO fundamentals', 'Google & Facebook Ads', 'Email campaigns', 'Analytics & KPIs', 'Content strategy'],
      curriculum: [
        { section: 'Digital Marketing Basics', lessons: [
          { id: 601, title: 'Marketing Fundamentals', duration: '9:15', type: 'video', free: true },
          { id: 602, title: 'Understanding Your Audience', duration: '16:30', type: 'video', free: false },
        ]},
      ],
      instructorId: instructor2.id,
      isPublished: true,
    },
  ];

  const createdCourses = [];
  for (const courseData of coursesData) {
    const course = await prisma.course.create({ data: courseData });
    createdCourses.push(course);
  }

  // ─── Enroll student (courses 1 and 3, matching mockData) ──
  await prisma.enrollment.create({
    data: { userId: student.id, courseId: createdCourses[0].id, progressPercentage: 72 },
  });
  await prisma.enrollment.create({
    data: { userId: student.id, courseId: createdCourses[2].id, progressPercentage: 35 },
  });

  console.log('✅ Database seeded successfully!\n');
  console.log('Demo credentials:');
  console.log('  Student:    student@lms.com / password123');
  console.log('  Instructor: instructor@lms.com / password123');
  console.log('  Admin:      admin@lms.com / password123\n');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
