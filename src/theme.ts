import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/** Soft icy-blue, pale lavender, and crisp white. */
export const C = {
  bg: '#E7F0FA',
  bg2: '#F6F1FA',
  card: '#FFFFFF',
  ink: '#1B2744',
  sub: '#7E8BA3',
  pink: '#4F74D6',
  pinkSoft: '#E4ECFA',
  lilac: '#D9CCF5',
  mint: '#DDF3D8',
  mintDark: '#7EBF8A',
  sky: '#D7E6F8',
  navy: '#1B2744',
  sun: '#F6D48A',
  period: '#F2A8BC',
  line: '#E3EAF3',
  cta: '#C9D6F8',
  ctaText: '#243356',
  solid: '#5B86E8',
  danger: '#C4546A',
  blush: '#FDE8EE',
  cloud: '#FBF8FF',
};

export const serif: TextStyle = {
  fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' }),
};

export const cardShadow: ViewStyle = {
  shadowColor: '#8AA0C4',
  shadowOpacity: 0.18,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 8 },
  elevation: 3,
};

export const RISK_COLORS = ['#7EBF8A', '#B7D9A4', '#F0C56A', '#F0A07A', '#E57A9A'];

export const FLOWS = [
  { id: 'spotting', name: 'Spotting', drops: 1 },
  { id: 'light', name: 'Light', drops: 1 },
  { id: 'medium', name: 'Medium', drops: 2 },
  { id: 'heavy', name: 'Heavy', drops: 3 },
] as const;
export type Flow = (typeof FLOWS)[number]['id'];

export const ESTIMATE = 'General estimates, not medical advice.';
