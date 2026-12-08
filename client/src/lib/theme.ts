export type ThemePreference = 'light' | 'dark';

const THEME_STORAGE_KEY = 'careerlens-theme';
const THEME_CHANGE_EVENT = 'careerlens-theme-change';

export function getThemePreference(): ThemePreference {
  return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
}

export function setThemePreference(theme: ThemePreference): void {
  localStorage.setItem(THEME_STORAGE_KEY, theme);
  document.documentElement.classList.toggle('dark', theme === 'dark');
  window.dispatchEvent(new CustomEvent<ThemePreference>(THEME_CHANGE_EVENT, { detail: theme }));
}

export function subscribeToThemePreference(listener: (theme: ThemePreference) => void): () => void {
  const handleChange = (event: Event) => listener((event as CustomEvent<ThemePreference>).detail);
  window.addEventListener(THEME_CHANGE_EVENT, handleChange);
  return () => window.removeEventListener(THEME_CHANGE_EVENT, handleChange);
}
