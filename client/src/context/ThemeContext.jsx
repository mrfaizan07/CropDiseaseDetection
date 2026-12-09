import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const ThemeContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => useContext(ThemeContext);

function getSystemScheme() {
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

function getStoredThemeMode() {
  try {
    const saved = localStorage.getItem('farmguru_theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return 'system';
}

export const ThemeProvider = ({ children }) => {
  const [themeMode, setThemeModeState] = useState(getStoredThemeMode);
  const [systemScheme, setSystemScheme] = useState(getSystemScheme);

  const [language, setLanguage] = useState(() => {
    try {
      const saved = localStorage.getItem('farmguru_lang');
      return saved === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });

  const resolvedTheme = themeMode === 'system' ? systemScheme : themeMode;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemScheme(e.matches ? 'dark' : 'light');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'farmguru_theme') {
        setThemeModeState(e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'system');
      }
      if (e.key === 'farmguru_lang') {
        setLanguage(e.newValue === 'hi' ? 'hi' : 'en');
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');

    if (colorSchemeMeta) {
      colorSchemeMeta.setAttribute('content', themeMode === 'system' ? 'light dark' : themeMode);
    }
    root.setAttribute('data-theme', resolvedTheme);
    root.style.colorScheme = resolvedTheme;

    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', resolvedTheme === 'dark' ? '#090d0b' : '#14532d');
    }

    try {
      if (themeMode === 'system') {
        localStorage.removeItem('farmguru_theme');
      } else {
        localStorage.setItem('farmguru_theme', themeMode);
      }
    } catch {
      // ignore storage errors
    }
  }, [themeMode, resolvedTheme]);

  useEffect(() => {
    document.documentElement.setAttribute('lang', language);
    try {
      localStorage.setItem('farmguru_lang', language);
    } catch {
      // ignore storage errors
    }
  }, [language]);

  const setTheme = useCallback((next) => {
    if (next === 'light' || next === 'dark' || next === 'system') {
      setThemeModeState(next);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    const target = resolvedTheme === 'dark' ? 'light' : 'dark';
    if (target === systemScheme) {
      setThemeModeState('system');
    } else {
      setThemeModeState(target);
    }
  }, [resolvedTheme, systemScheme]);

  return (
    <ThemeContext.Provider
      value={{
        theme: resolvedTheme,
        themeMode,
        systemScheme,
        setTheme,
        toggleTheme,
        language,
        setLanguage
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};
