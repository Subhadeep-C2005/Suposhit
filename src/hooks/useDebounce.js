import { useState, useEffect } from 'react';

/**
 * Hook to debounce value changes (useful for search filters, growth metric inputs).
 * 
 * @param {any} value 
 * @param {number} delay (ms)
 * @returns {any} debouncedValue
 */
export function useDebounce(value, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

export default useDebounce;
