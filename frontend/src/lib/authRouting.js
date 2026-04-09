const ACTIVE_WORKSPACE_KEY = 'lms_active_workspace';
const LEARNING_PATHS = ['/dashboard', '/checkout', '/learn/', '/quiz/', '/certificate/', '/profile'];

export function normalizeRole(role) {
  return String(role || 'student').toLowerCase();
}

export function normalizeWorkspace(workspace) {
  const normalizedWorkspace = String(workspace || '').toLowerCase();
  return ['student', 'instructor', 'admin'].includes(normalizedWorkspace) ? normalizedWorkspace : 'student';
}

export function getRoleLabel(role) {
  const normalizedRole = normalizeRole(role);
  if (normalizedRole === 'super_admin') return 'Super Admin';
  if (normalizedRole === 'admin') return 'Admin';
  if (normalizedRole === 'instructor') return 'Instructor';
  return 'Student';
}

export function getAvailableWorkspaces(role) {
  const normalizedRole = normalizeRole(role);
  if (normalizedRole === 'super_admin' || normalizedRole === 'admin') return ['admin'];
  if (normalizedRole === 'instructor') return ['student', 'instructor'];
  return ['student'];
}

export function requiresProfileCompletion(role) {
  return normalizeRole(role) === 'instructor';
}

export function hasSavedInstructorProfile(user) {
  if (!user || normalizeRole(user.role) !== 'instructor') return false;

  const expertise = Array.isArray(user.expertise)
    ? user.expertise.filter(Boolean)
    : String(user.expertise || '')
        .split(',')
        .map(item => item.trim())
        .filter(Boolean);

  const requiredFields = [
    user.headline,
    user.bio,
    user.location,
  ];

  const hasRequiredFields = requiredFields.every(value => String(value || '').trim().length > 0);
  const hasSupportingDetails = [
    user.institution,
    user.graduation,
    user.company,
    user.website,
  ].some(value => String(value || '').trim().length > 0) || expertise.length > 0;

  return hasRequiredFields && hasSupportingDetails;
}

export function isProfileSetupComplete(user) {
  if (!user) return false;
  if (!requiresProfileCompletion(user.role)) return true;
  return Boolean(user.profileCompleted) || hasSavedInstructorProfile(user);
}

export function canAccessLearningWorkspace(role) {
  return getAvailableWorkspaces(role).includes('student');
}

function getStorage() {
  if (typeof window === 'undefined') return null;
  return window.localStorage;
}

function getDefaultWorkspace(role) {
  const normalizedRole = normalizeRole(role);
  if (normalizedRole === 'super_admin' || normalizedRole === 'admin') return 'admin';
  if (normalizedRole === 'instructor') return 'instructor';
  return 'student';
}

export function syncWorkspaceForRole(role) {
  const storage = getStorage();
  if (!role) {
    return storage ? normalizeWorkspace(storage.getItem(ACTIVE_WORKSPACE_KEY)) : 'student';
  }

  const availableWorkspaces = getAvailableWorkspaces(role);
  const storedWorkspace = storage ? normalizeWorkspace(storage.getItem(ACTIVE_WORKSPACE_KEY)) : null;
  const resolvedWorkspace = storedWorkspace && availableWorkspaces.includes(storedWorkspace)
    ? storedWorkspace
    : getDefaultWorkspace(role);

  if (storage) {
    storage.setItem(ACTIVE_WORKSPACE_KEY, resolvedWorkspace);
  }

  return resolvedWorkspace;
}

export function getActiveWorkspace(role) {
  return syncWorkspaceForRole(role);
}

export function setActiveWorkspace(role, workspace) {
  const normalizedWorkspace = normalizeWorkspace(workspace);
  const resolvedWorkspace = getAvailableWorkspaces(role).includes(normalizedWorkspace)
    ? normalizedWorkspace
    : getDefaultWorkspace(role);

  const storage = getStorage();
  if (storage) {
    storage.setItem(ACTIVE_WORKSPACE_KEY, resolvedWorkspace);
  }

  return resolvedWorkspace;
}

export function clearActiveWorkspace() {
  const storage = getStorage();
  if (storage) {
    storage.removeItem(ACTIVE_WORKSPACE_KEY);
  }
}

export function getWorkspaceLabel(workspace) {
  const normalizedWorkspace = normalizeWorkspace(workspace);
  if (normalizedWorkspace === 'instructor') return 'Teach';
  if (normalizedWorkspace === 'admin') return 'Admin';
  return 'Learn';
}

export function getDashboardPath(role, preferredWorkspace) {
  const normalizedRole = normalizeRole(role);
  const workspace = preferredWorkspace ? normalizeWorkspace(preferredWorkspace) : getActiveWorkspace(normalizedRole);

  if (normalizedRole === 'super_admin' || normalizedRole === 'admin') return '/admin';
  if (normalizedRole === 'instructor') {
    return workspace === 'student' ? '/dashboard' : '/instructor';
  }
  return '/dashboard';
}

function canAccessPath(role, requestedPath) {
  const normalizedRole = normalizeRole(role);
  if (!requestedPath) return false;

  if (requestedPath.startsWith('/admin')) {
    return normalizedRole === 'admin' || normalizedRole === 'super_admin';
  }

  if (requestedPath.startsWith('/instructor')) {
    return normalizedRole === 'instructor';
  }

  if (LEARNING_PATHS.some(path => requestedPath.startsWith(path))) {
    return canAccessLearningWorkspace(normalizedRole);
  }

  return true;
}

export function getPostAuthPath(role, requestedPath, preferredWorkspace) {
  const fallbackPath = getDashboardPath(role, preferredWorkspace);

  if (!requestedPath || ['/', '/login', '/register', '/forgot-password'].includes(requestedPath)) {
    return fallbackPath;
  }

  return canAccessPath(role, requestedPath) ? requestedPath : fallbackPath;
}
