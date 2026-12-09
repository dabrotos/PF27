import {useCallback, useEffect, useRef, useState} from 'react';

export type ThemeMode = 'dark' | 'light';

const STORAGE_KEY = 'placefest_theme';
const MANUAL_KEY = 'placefest_theme_manual';

function getTimeBasedTheme(date: Date = new Date()): ThemeMode {
  const hour = date.getHours();
  return hour >= 6 && hour < 18 ? 'light' : 'dark';
}

function hasManualOverride(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(MANUAL_KEY) === '1';
  } catch {
    return false;
  }
}

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    if (window.localStorage.getItem(MANUAL_KEY) === '1') {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    }
  } catch {
    // ignore storage errors
  }
  return getTimeBasedTheme();
}

export function useTheme() {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);
  const isManualRef = useRef<boolean>(hasManualOverride());

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', theme === 'dark' ? '#1C1F24' : '#E2E5E9');
    }
  }, [theme]);

  useEffect(() => {
    if (isManualRef.current) return;
    const intervalId = window.setInterval(() => {
      if (isManualRef.current) return;
      const next = getTimeBasedTheme();
      setThemeState((prev) => (prev === next ? prev : next));
    }, 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const persistManualTheme = useCallback((nextTheme: ThemeMode) => {
    isManualRef.current = true;
    try {
      window.localStorage.setItem(STORAGE_KEY, nextTheme);
      window.localStorage.setItem(MANUAL_KEY, '1');
    } catch {
      // ignore storage errors
    }
  }, []);

  const setTheme = useCallback(
    (nextOrUpdater: ThemeMode | ((prev: ThemeMode) => ThemeMode)) => {
      setThemeState((prev) => {
        const resolved =
          typeof nextOrUpdater === 'function' ? nextOrUpdater(prev) : nextOrUpdater;
        persistManualTheme(resolved);
        return resolved;
      });
    },
    [persistManualTheme]
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, [setTheme]);

  return {theme, isDark: theme === 'dark', setTheme, toggleTheme};
}
