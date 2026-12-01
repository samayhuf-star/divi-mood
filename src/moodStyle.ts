import type { MoodLevel } from './engine/cycle';

export const MOOD_STYLE: Record<MoodLevel, { bg: string; accent: string; mark: string; line: string; heart: string }> = {
  6: { bg: '#FDECEE', accent: '#E25B6A', mark: '🌶', line: 'A bright, lively kind of day.', heart: '#E25B6A' },
  5: { bg: '#FFF6D8', accent: '#E2B14A', mark: '☀️', line: "You're doing great.", heart: '#F0C14A' },
  4: { bg: '#E7F0FF', accent: '#6E97E0', mark: '≈', line: "You're doing great.", heart: '#7BA4E8' },
  3: { bg: '#F3F4F7', accent: '#8B93A7', mark: '☁️', line: 'A steady day. Go gently.', heart: '#A9B0BE' },
  2: { bg: '#F3EEF8', accent: '#9A8BB8', mark: '🌙', line: 'Take it softly today.', heart: '#B9A6D6' },
  1: { bg: '#F6EEE6', accent: '#C08A5A', mark: '🍫', line: 'Cozy up. Sweetness is allowed.', heart: '#C08A5A' },
};

/** Picker order echoes the soft grid: lively, sunny, calm, low, tired, comfort. */
export const PICKER_ORDER: MoodLevel[] = [6, 5, 4, 2, 3, 1];
