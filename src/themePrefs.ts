import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'wifeymood.theme';

export type AccentTheme = 'sky' | 'lilac' | 'mint' | 'blush';

export const ACCENT_THEMES: { id: AccentTheme; label: string; swatch: string }[] = [
  { id: 'sky', label: 'Sky', swatch: '#5B86E8' },
  { id: 'lilac', label: 'Lilac', swatch: '#9B7ED9' },
  { id: 'mint', label: 'Mint', swatch: '#5FAF7A' },
  { id: 'blush', label: 'Blush', swatch: '#E57A9A' },
];

let accent: AccentTheme = 'sky';
const listeners = new Set<(a: AccentTheme) => void>();

AsyncStorage.getItem(KEY).then((v) => {
  if (v && ACCENT_THEMES.some((t) => t.id === v)) {
    accent = v as AccentTheme;
    listeners.forEach((l) => l(accent));
  }
}).catch(() => {});

export function getAccentTheme(): AccentTheme {
  return accent;
}

export function subscribeAccentTheme(listener: (a: AccentTheme) => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function setAccentTheme(next: AccentTheme): void {
  accent = next;
  AsyncStorage.setItem(KEY, next).catch(() => {});
  listeners.forEach((l) => l(accent));
}

export function clearAccentTheme(): void {
  accent = 'sky';
  AsyncStorage.removeItem(KEY).catch(() => {});
  listeners.forEach((l) => l(accent));
}
