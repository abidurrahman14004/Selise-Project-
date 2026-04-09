const POST_AUTH_INTENT_KEY = 'lms_post_auth_intent';

function getStorage() {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage;
}

export function setPostAuthIntent(intent) {
  const storage = getStorage();
  if (!storage || !intent) return;
  storage.setItem(
    POST_AUTH_INTENT_KEY,
    JSON.stringify({
      ...intent,
      createdAt: new Date().toISOString(),
    }),
  );
}

export function getPostAuthIntent() {
  const storage = getStorage();
  if (!storage) return null;

  try {
    const raw = storage.getItem(POST_AUTH_INTENT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    storage.removeItem(POST_AUTH_INTENT_KEY);
    return null;
  }
}

export function clearPostAuthIntent() {
  const storage = getStorage();
  if (storage) {
    storage.removeItem(POST_AUTH_INTENT_KEY);
  }
}
