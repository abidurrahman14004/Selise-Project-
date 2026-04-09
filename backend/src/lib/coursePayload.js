const CONTENT_TYPE_MAP = {
  video: 'VIDEO',
  pdf: 'PDF',
  quiz: 'QUIZ',
  article: 'TEXT',
  text: 'TEXT',
};

function cleanString(value) {
  if (typeof value !== 'string') return '';
  const next = value.trim();
  if (!next) return '';
  if (['null', 'undefined'].includes(next.toLowerCase())) return '';
  return next;
}

function cleanOptionalString(value) {
  const next = cleanString(value);
  return next || null;
}

function cleanStringArray(values = []) {
  if (!Array.isArray(values)) return [];
  return values.map(cleanString).filter(Boolean);
}

function slugify(title) {
  return cleanString(title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

function parseDurationToSeconds(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(0, Math.round(value));
  }

  if (typeof value !== 'string') return null;
  const raw = value.trim();
  if (!raw) return null;

  if (/^\d+$/.test(raw)) return Number(raw);

  const parts = raw.split(':').map(part => Number(part));
  if (parts.some(part => Number.isNaN(part))) return null;
  if (parts.length === 2) return (parts[0] * 60) + parts[1];
  if (parts.length === 3) return (parts[0] * 3600) + (parts[1] * 60) + parts[2];
  return null;
}

function formatTotalDuration(totalSeconds, lessonCount) {
  if (!totalSeconds) return `${Math.max(lessonCount, 1)} lessons`;

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.round((totalSeconds % 3600) / 60);

  if (hours && minutes) return `${hours}h ${minutes}m`;
  if (hours) return `${hours} hours`;
  return `${Math.max(minutes, 1)} min`;
}

function normalizeAssetMeta(meta) {
  if (!meta || typeof meta !== 'object' || Array.isArray(meta)) return null;

  const payload = {
    originalName: cleanOptionalString(meta.originalName),
    filename: cleanOptionalString(meta.filename),
    mimeType: cleanOptionalString(meta.mimeType),
    sizeBytes: typeof meta.sizeBytes === 'number' && Number.isFinite(meta.sizeBytes) ? meta.sizeBytes : null,
    storagePath: cleanOptionalString(meta.storagePath),
    publicURL: cleanOptionalString(meta.publicURL || meta.url),
  };

  if (!Object.values(payload).some(Boolean)) return null;
  return payload;
}

function normalizeLessonType(value) {
  const key = cleanString(value).toLowerCase();
  return CONTENT_TYPE_MAP[key] || 'VIDEO';
}

function normalizeLesson(lesson = {}, sectionTitle, sectionIndex, lessonIndex) {
  const contentType = normalizeLessonType(lesson.type || lesson.contentType);
  const videoURL = cleanOptionalString(lesson.videoURL);
  const mediaURL = cleanOptionalString(lesson.mediaURL);
  const markdownContent = cleanOptionalString(lesson.markdown || lesson.markdownContent);
  const duration = parseDurationToSeconds(lesson.duration);

  return {
    title: cleanString(lesson.title) || `Lesson ${lessonIndex + 1}`,
    description: cleanOptionalString(lesson.description) || cleanOptionalString(sectionTitle),
    duration,
    contentType,
    videoURL,
    videoMeta: normalizeAssetMeta(lesson.videoMeta),
    mediaURL,
    mediaMeta: normalizeAssetMeta(lesson.mediaMeta),
    markdownContent,
    content: cleanOptionalString(lesson.content),
    orderIndex: typeof lesson.orderIndex === 'number' ? lesson.orderIndex : (sectionIndex * 100) + lessonIndex,
    isPublished: lesson.isPublished !== false,
    isPreview: lesson.isPreview === true,
  };
}

function normalizeSections(rawSections = []) {
  if (!Array.isArray(rawSections)) return { sections: [], lessons: [], totalSeconds: 0 };

  const sections = [];
  const lessons = [];
  let totalSeconds = 0;

  rawSections.forEach((section, sectionIndex) => {
    const sectionTitle = cleanString(section?.title) || `Section ${sectionIndex + 1}`;
    const normalizedLessons = Array.isArray(section?.lessons)
      ? section.lessons.map((lesson, lessonIndex) => normalizeLesson(lesson, sectionTitle, sectionIndex, lessonIndex))
      : [];

    normalizedLessons.forEach(lesson => {
      if (lesson.duration) totalSeconds += lesson.duration;
      lessons.push(lesson);
    });

    sections.push({
      title: sectionTitle,
      lessons: normalizedLessons.map(lesson => ({
        title: lesson.title,
        type: lesson.contentType.toLowerCase(),
        duration: lesson.duration,
        isPreview: lesson.isPreview,
        videoURL: lesson.videoURL,
        mediaURL: lesson.mediaURL,
        markdownContent: lesson.markdownContent,
      })),
    });
  });

  return { sections, lessons, totalSeconds };
}

function validateCourseStructure(lessons, { publishing = false } = {}) {
  const errors = [];

  if (!lessons.length) {
    errors.push('At least one lesson is required.');
    return errors;
  }

  const hasVideo = lessons.some(lesson => Boolean(lesson.videoURL));
  const hasClassNotes = lessons.some(lesson => Boolean(lesson.mediaURL || lesson.markdownContent));

  if (!hasVideo) errors.push('At least one lesson must include a video.');
  if (!hasClassNotes) errors.push('At least one lesson must include class notes.');

  if (!publishing) return errors;

  lessons.forEach((lesson, index) => {
    const label = `Lesson ${index + 1} (${lesson.title})`;
    if (lesson.contentType === 'VIDEO' && !lesson.videoURL) {
      errors.push(`${label} must include a video upload or URL before publishing.`);
    }
    if (lesson.contentType !== 'QUIZ' && !lesson.mediaURL && !lesson.markdownContent) {
      errors.push(`${label} must include class notes before publishing.`);
    }
  });

  return errors;
}

function buildCourseCreateInput(payload, instructorId) {
  const { sections, lessons, totalSeconds } = normalizeSections(payload.sections);
  const isPublished = payload.isPublished === true || payload.published === true;

  const courseData = {
    title: cleanString(payload.title),
    subtitle: cleanOptionalString(payload.subtitle),
    slug: slugify(payload.slug || payload.title),
    description: cleanString(payload.description),
    thumbnailURL: cleanOptionalString(payload.thumbnailURL),
    thumbnailMeta: normalizeAssetMeta(payload.thumbnailMeta),
    price: Number(payload.price) > 0 ? Number(payload.price) : 0,
    originalPrice: Number(payload.originalPrice) > 0 ? Number(payload.originalPrice) : null,
    totalDuration: formatTotalDuration(totalSeconds, lessons.length),
    level: cleanOptionalString(payload.level) || 'All Levels',
    language: cleanOptionalString(payload.language) || 'English',
    category: cleanOptionalString(payload.category) || 'Development',
    tags: cleanStringArray(payload.tags),
    whatYouLearn: cleanStringArray(payload.whatYouLearn),
    requirements: cleanStringArray(payload.requirements),
    curriculum: sections,
    promoVideoURL: cleanOptionalString(payload.promoVideoURL || payload.promoVideo),
    isPublished,
    instructorId,
  };

  return { courseData, lessons, isPublished };
}

function buildCourseUpdateInput(payload) {
  const data = {};
  const plainMappings = {
    title: value => cleanString(value),
    subtitle: value => cleanOptionalString(value),
    description: value => cleanString(value),
    thumbnailURL: value => cleanOptionalString(value),
    price: value => Number(value),
    originalPrice: value => (Number(value) > 0 ? Number(value) : null),
    isPublished: value => value === true,
    category: value => cleanOptionalString(value),
    level: value => cleanOptionalString(value),
    language: value => cleanOptionalString(value),
    promoVideoURL: value => cleanOptionalString(value),
  };

  Object.entries(plainMappings).forEach(([key, mapper]) => {
    if (payload[key] !== undefined) data[key] = mapper(payload[key]);
  });

  if (payload.promoVideo !== undefined) data.promoVideoURL = cleanOptionalString(payload.promoVideo);
  if (payload.thumbnailMeta !== undefined) data.thumbnailMeta = normalizeAssetMeta(payload.thumbnailMeta);
  if (payload.tags !== undefined) data.tags = cleanStringArray(payload.tags);
  if (payload.whatYouLearn !== undefined) data.whatYouLearn = cleanStringArray(payload.whatYouLearn);
  if (payload.requirements !== undefined) data.requirements = cleanStringArray(payload.requirements);

  if (payload.sections !== undefined) {
    const { sections, lessons, totalSeconds } = normalizeSections(payload.sections);
    data.curriculum = sections;
    data.totalDuration = formatTotalDuration(totalSeconds, lessons.length);
    data._normalizedLessons = lessons;
  }

  if (payload.title && !payload.slug) {
    data.slug = slugify(payload.title);
  }

  return data;
}

module.exports = {
  buildCourseCreateInput,
  buildCourseUpdateInput,
  cleanOptionalString,
  cleanString,
  cleanStringArray,
  normalizeAssetMeta,
  normalizeSections,
  parseDurationToSeconds,
  slugify,
  validateCourseStructure,
};
