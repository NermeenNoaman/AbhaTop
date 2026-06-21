import axios from 'axios';

// The Base URL for your .NET backend
const API_URL = 'https://abhatoptou.com/api/api';

/**
 * The backend base used to resolve legacy relative upload paths.
 * Only used as a fallback for paths that do NOT start with http(s)://.
 * All new Cloudinary URLs are absolute and bypass this entirely.
 */
export const BACKEND_URL = 'https://abhatoptou.com';

/**
 * Legacy constant kept for backward compatibility.
 * New uploads use Cloudinary and return absolute https://res.cloudinary.com/... URLs.
 */
export const IMAGE_BASE_URL = 'https://abhatoptou.com/uploads/';

/**
 * Strings that the backend stores when an asset has been deleted or was never
 * uploaded. Any path matching one of these must be treated as "no image".
 */
const DEAD_IMAGE_MARKERS = [
  'deleted_asset.jpg',
  'deleted_asset',
  'no_image',
  'placeholder',
  'default.jpg',
  'default.png',
];

/**
 * Returns true when the raw image string from the API should be treated as
 * a missing / broken asset rather than fetched from the server.
 */
export function isDeadImagePath(path: string | null | undefined): boolean {
  if (!path || path.trim() === '') return true;
  const lower = path.toLowerCase().trim();
  return DEAD_IMAGE_MARKERS.some((marker) => lower.includes(marker));
}

/**
 * Convert an image path returned by the API into an absolute URL the browser
 * can load. Handles four cases in strict priority order:
 *
 *  1. ✅ Cloudinary URLs  (https://res.cloudinary.com/...) and ALL other
 *     absolute http:// / https:// URLs — returned EXACTLY AS-IS.
 *     No backend prefix is ever appended. This is the primary case now
 *     that all uploads go through Cloudinary.
 *
 *  2. ✅ data: / blob: URIs (local file preview URLs) — returned AS-IS.
 *
 *  3. ✅ Relative paths (e.g. "/uploads/abc.jpg") — legacy IIS-hosted files
 *     only. Prefixed with BACKEND_URL → https://abhatoptou.com/...
 *
 *  4. ✅ Null / empty / dead-asset strings → returns '' so callers can
 *     render a local placeholder without firing a broken network request.
 */
export function getFullImageUrl(path: string | null | undefined): string {
  if (isDeadImagePath(path)) return '';
  const p = (path as string).trim();
  const lowerP = p.toLowerCase();

  // ✅ CRITICAL — Cloudinary & all absolute URLs pass through unchanged.
  // Must be checked FIRST before any prefix logic runs.
  if (
    lowerP.startsWith('http://') ||
    lowerP.startsWith('https://') ||
    lowerP.startsWith('data:') ||
    lowerP.startsWith('blob:')
  ) {
    return p;
  }

  // Legacy relative path (old IIS /uploads/ storage) — prefix with backend root.
  // Avoid double slashes: BACKEND_URL has no trailing slash.
  return `${BACKEND_URL}${p.startsWith('/') ? '' : '/'}${p}`;
}

const api = axios.create({
  baseURL: API_URL,
});

// Request interceptor to automatically attach the auth token to every request
api.interceptors.request.use(
  (config) => {
    // You mentioned you are using localStorage for the token
    const token = localStorage.getItem('token');
    
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ===== Response Interceptor =====
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      console.warn('Unauthorized! Token has expired. Logging out automatically.');
      
      // Clear all authentication data
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('userName');
      localStorage.removeItem('userPhone');
      localStorage.removeItem('userEmail');
      localStorage.removeItem('userRole');
      
      // Redirect to login page
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const publicApi = axios.create({
  baseURL: API_URL,
});

export default api;
