import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

const stroke = { strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };

export function BellIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path d="M6 9.2a6 6 0 1 1 12 0c0 4.2 1.4 5.6 2 6.8H4c.6-1.2 2-2.6 2-6.8Z" stroke={color} {...stroke} />
      <Path d="M10 18.2a2 2 0 0 0 4 0" stroke={color} {...stroke} />
    </Svg>
  );
}

export function PeopleIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Circle cx={9} cy={9} r={3} stroke={color} {...stroke} />
      <Path d="M3.8 18.2c.8-2.4 2.6-3.6 5.2-3.6s4.4 1.2 5.2 3.6" stroke={color} {...stroke} />
      <Circle cx={16.2} cy={9.2} r={2.3} stroke={color} {...stroke} />
      <Path d="M16 14.6c1.8.2 3.2 1.2 3.9 3.2" stroke={color} {...stroke} />
    </Svg>
  );
}

export function HomeIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path d="M4 11.2 12 4.5l8 6.7V20a1 1 0 0 1-1 1h-5.2v-5.2H10.2V21H5a1 1 0 0 1-1-1v-8.8Z" stroke={color} {...stroke} />
    </Svg>
  );
}

export function CalendarIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path d="M5 6.5h14a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7.5a1 1 0 0 1 1-1Z" stroke={color} {...stroke} />
      <Path d="M4 10.5h16M8 4.5v3M16 4.5v3" stroke={color} {...stroke} />
    </Svg>
  );
}

export function JournalIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path d="M7 4.5h9.2A2.3 2.3 0 0 1 18.5 6.8V20l-4.2-2.2L10 20l-3 .1V6.2A1.7 1.7 0 0 1 8.5 4.5" stroke={color} {...stroke} />
      <Path d="M9 9.2h6.2M9 12.4h4.4" stroke={color} {...stroke} />
    </Svg>
  );
}

export function GearIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={3} stroke={color} {...stroke} />
      <Path d="M12 3.8v2.1M12 18.1v2.1M3.8 12h2.1M18.1 12h2.1M6.2 6.2l1.5 1.5M16.3 16.3l1.5 1.5M17.8 6.2l-1.5 1.5M7.7 16.3l-1.5 1.5" stroke={color} {...stroke} />
    </Svg>
  );
}

export function Sparkle({ color = '#C9B6F2', size = 22 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 2.2 13.6 9.2 20.6 12 13.6 14.8 12 21.8 10.4 14.8 3.4 12 10.4 9.2Z" fill={color} />
    </Svg>
  );
}

export function Heart({ color, size = 14 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 20s-7-4.4-7-9.2A4 4 0 0 1 12 8a4 4 0 0 1 7 2.8C19 15.6 12 20 12 20Z" fill={color} />
    </Svg>
  );
}

export function Flower({ color = '#F2A8BC' }: { color?: string }) {
  return (
    <Svg width={36} height={36} viewBox="0 0 36 36">
      <Circle cx={18} cy={18} r={16} fill="#FDE8EE" />
      <Circle cx={18} cy={12} r={4} fill={color} />
      <Circle cx={24} cy={16} r={4} fill={color} />
      <Circle cx={22} cy={23} r={4} fill={color} />
      <Circle cx={14} cy={23} r={4} fill={color} />
      <Circle cx={12} cy={16} r={4} fill={color} />
      <Circle cx={18} cy={18} r={2.4} fill="#F6D48A" />
    </Svg>
  );
}
