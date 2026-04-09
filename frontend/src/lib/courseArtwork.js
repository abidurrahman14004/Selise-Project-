function hashString(input) {
  return Array.from(String(input || 'course')).reduce((total, char) => {
    return (total * 31 + char.charCodeAt(0)) % 360;
  }, 17);
}

function shortenLabel(value, limit = 26) {
  const normalized = String(value || '').trim();
  if (!normalized) return 'Course Preview';
  return normalized.length > limit ? `${normalized.slice(0, limit - 1)}…` : normalized;
}

export function getCoursePlaceholder(title, category = 'LMS Course') {
  const hue = hashString(`${title}-${category}`);
  const primary = `hsl(${hue} 78% 48%)`;
  const secondary = `hsl(${(hue + 42) % 360} 78% 58%)`;
  const badge = shortenLabel(category, 16).toUpperCase();
  const heading = shortenLabel(title, 28);

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" role="img" aria-label="${heading}">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${primary}" />
          <stop offset="100%" stop-color="${secondary}" />
        </linearGradient>
      </defs>
      <rect width="800" height="450" rx="32" fill="url(#bg)" />
      <circle cx="680" cy="84" r="96" fill="rgba(255,255,255,0.12)" />
      <circle cx="118" cy="354" r="124" fill="rgba(255,255,255,0.1)" />
      <rect x="54" y="50" width="170" height="40" rx="20" fill="rgba(255,255,255,0.18)" />
      <text x="139" y="76" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="#ffffff">${badge}</text>
      <text x="54" y="210" font-family="Arial, sans-serif" font-size="44" font-weight="800" fill="#ffffff">${heading}</text>
      <text x="54" y="248" font-family="Arial, sans-serif" font-size="22" font-weight="500" fill="rgba(255,255,255,0.88)">EduProLMS course preview</text>
      <g transform="translate(628 274)">
        <circle cx="0" cy="0" r="58" fill="rgba(255,255,255,0.18)" />
        <polygon points="-12,-22 24,0 -12,22" fill="#ffffff" />
      </g>
    </svg>
  `.trim();

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export function getCourseImageSource(thumbnail, meta = {}) {
  if (thumbnail && String(thumbnail).trim()) return thumbnail;
  return getCoursePlaceholder(meta.title, meta.category);
}

export function applyCourseImageFallback(event, meta = {}) {
  const nextSource = getCoursePlaceholder(meta.title, meta.category);
  if (event?.currentTarget) {
    event.currentTarget.onerror = null;
    event.currentTarget.src = nextSource;
  }
}
