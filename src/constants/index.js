export * from './roles.js';
export * from './navigation.js';

export const APP_CONFIG = {
  NAME: 'SUPOSHIT',
  TAGLINE: 'Healthy Children. Brighter Tomorrow.',
  VERSION: '1.0.0 (Demo Release)',
  API_BASE_URL: (typeof import.meta.env !== 'undefined' && import.meta.env.VITE_API_BASE_URL) || '/api',
};
