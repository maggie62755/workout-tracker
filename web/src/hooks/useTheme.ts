import { useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';

const THEME_STORAGE_KEY = 'wt_theme_v1';

function readStoredTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    if (val === 'light' || val === 'dark' || val === 'system') return val;
  } catch {
    // ignore
  }
  return 'system';
}

export function useTheme() {
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => readStoredTheme());
  const [resolvedDark, setResolvedDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const stored = readStoredTheme();
    if (stored === 'dark') return true;
    if (stored === 'light') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themeMode);
    } catch {
      // ignore
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const apply = () => {
      const isDark =
        themeMode === 'dark' || (themeMode === 'system' && media.matches);
      setResolvedDark(isDark);
      document.documentElement.classList.toggle('dark', isDark);

      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', isDark ? '#000000' : '#F2F2F7');
      }
      const iosBar = document.querySelector(
        'meta[name="apple-mobile-web-app-status-bar-style"]'
      );
      if (iosBar) {
        iosBar.setAttribute('content', isDark ? 'black-translucent' : 'default');
      }
    };

    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [themeMode]);

  const toggleLightDark = () => {
    setThemeMode(resolvedDark ? 'light' : 'dark');
  };

  return {
    themeMode,
    resolvedDark,
    setThemeMode,
    toggleLightDark,
  };
}
