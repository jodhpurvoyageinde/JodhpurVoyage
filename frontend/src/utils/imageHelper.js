export const IMAGE_CATEGORIES = [
  'website',
  'destinations',
  'hotels',
  'packages',
  'banners',
  'gallery',
  'blogs',
  'users',
  'categories',
  'general'
];

/**
 * Resolve any stored image path (e.g. "/uploads/destinations/foo.jpg",
 * "uploads/destinations/foo.jpg", or an external URL) into a usable URL.
 */
export function getImageUrl(src) {
  if (!src || typeof src !== 'string') return '';
  const trimmed = src.trim();
  if (!trimmed) return '';
  if (/^(https?:)?\/\//i.test(trimmed) || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  const normalized = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  // In Vite dev/prod, /uploads is served/proxied from the backend origin if configured
  const apiBase = import.meta.env.VITE_API_URL || '';
  if (apiBase && /^https?:\/\//i.test(apiBase) && normalized.startsWith('/uploads/')) {
    try {
      const origin = new URL(apiBase).origin;
      return `${origin}${normalized}`;
    } catch {
      return normalized;
    }
  }
  return normalized;
}
