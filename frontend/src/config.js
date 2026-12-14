// Backend base URL. Set VITE_API_URL at build time (e.g. in Vercel's env vars) for production.
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');
