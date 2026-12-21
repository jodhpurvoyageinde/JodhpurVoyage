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

const DEFAULT_API_ORIGIN = 'https://apijodhpurvoyage.syspolyindia.com';

export function getApiOrigin() {
  const apiBase = import.meta.env.VITE_API_URL || '';
  if (apiBase && /^https?:\/\//i.test(apiBase)) {
    try {
      return new URL(apiBase).origin;
    } catch {
      // ignore invalid URL
    }
  }
  if (typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)) {
    return '';
  }
  return DEFAULT_API_ORIGIN;
}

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
  if (normalized.startsWith('/uploads/')) {
    const origin = getApiOrigin();
    return origin ? `${origin}${normalized}` : normalized;
  }
  return normalized;
}
