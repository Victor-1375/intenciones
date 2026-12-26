import { useEffect } from 'react';
import type { ThemePreference } from '../db/types';

function applyTheme(preference: ThemePreference): void {
  const prefersDark =
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = preference === 'dark' || (preference === 'system' && prefersDark);

  document.documentElement.classList.toggle('dark', isDark);

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', isDark ? '#0c0a09' : '#fafaf9');
  }

  try {
    localStorage.setItem('intenciones-theme', preference);
  } catch {
    // ignore storage errors in restricted contexts
  }
}

export function useTheme(preference: ThemePreference): void {
  useEffect(() => {
    applyTheme(preference);

    if (preference !== 'system' || !window.matchMedia) {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => applyTheme('system');
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [preference]);
}
