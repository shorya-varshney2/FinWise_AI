import { useEffect, useState } from 'react';

/**
 * Syncs React state with browser localStorage safely with fallback on parse failure.
 */
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = window.localStorage.getItem(key);
      if (stored !== null) {
        return JSON.parse(stored);
      }
    } catch {
      // Ignore storage access or JSON parse issues and fall back to initialValue.
    }
    return typeof initialValue === 'function' ? initialValue() : initialValue;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore quota exceeded or private-browsing storage restrictions.
    }
  }, [key, value]);

  return [value, setValue];
}
