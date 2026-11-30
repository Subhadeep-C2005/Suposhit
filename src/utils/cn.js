/**
 * Utility to combine conditionally applied class names into a single string.
 * Lightweight alternative to clsx/tailwind-merge without adding extra dependencies.
 * 
 * @param  {...any} classes 
 * @returns {string}
 */
export function cn(...classes) {
  return classes
    .flat()
    .filter(Boolean)
    .map((c) => String(c).trim())
    .join(' ');
}
