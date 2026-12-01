import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { MoodLevel } from '../engine/cycle';
import { PenguinIdle } from '../motion';

// Original cartoon penguin. The face (eyes, brows, mouth, extras) changes with mood level 1..5.
const NAVY = '#243044';
const BELLY = '#FFFFFF';
const ORANGE = '#FFA63D';
const CHEEK = '#F4C2C4';

function Eyes({ level }: { level: MoodLevel }) {
  const L = 118, R = 182, Y = 112;
  switch (level) {
    case 5: // happy closed arcs ^ ^
      return (
        <G stroke={NAVY} strokeWidth={6} strokeLinecap="round" fill="none">
          <Path d={`M${L - 14} ${Y + 4} Q${L} ${Y - 16} ${L + 14} ${Y + 4}`} />
          <Path d={`M${R - 14} ${Y + 4} Q${R} ${Y - 16} ${R + 14} ${Y + 4}`} />
        </G>
      );
    case 6: // wink + heart-struck eye
      return (
        <G>
          <Path d={`M${L - 14} ${Y + 4} Q${L} ${Y - 14} ${L + 14} ${Y + 4}`} stroke={NAVY} strokeWidth={6} strokeLinecap="round" fill="none" />
          <Circle cx={R} cy={Y} r={14} fill={NAVY} />
          <Path d={`M${R} ${Y + 8} c-12 -8 -10 -18 -3 -18 c3 0 3 2 3 3 c0 -1 0 -3 3 -3 c7 0 9 10 -3 18z`} fill="#FF5C8A" />
          <Path d={`M${L - 18} ${Y - 14} L${L + 12} ${Y - 18}`} stroke={NAVY} strokeWidth={4} strokeLinecap="round" />
        </G>
      );
    case 4: // bright round eyes with sparkle
      return (
        <G>
          <Circle cx={L} cy={Y} r={13} fill={NAVY} />
          <Circle cx={R} cy={Y} r={13} fill={NAVY} />
          <Circle cx={L + 4} cy={Y - 5} r={5} fill="#fff" />
          <Circle cx={R + 4} cy={Y - 5} r={5} fill="#fff" />
        </G>
      );
    case 3: // neutral
      return (
        <G>
          <Circle cx={L} cy={Y} r={10} fill={NAVY} />
          <Circle cx={R} cy={Y} r={10} fill={NAVY} />
          <Circle cx={L + 3} cy={Y - 3} r={3} fill="#fff" />
          <Circle cx={R + 3} cy={Y - 3} r={3} fill="#fff" />
        </G>
      );
    case 2: // grumpy: angled brows, narrowed eyes
      return (
        <G>
          <Circle cx={L} cy={Y + 2} r={9} fill={NAVY} />
          <Circle cx={R} cy={Y + 2} r={9} fill={NAVY} />
          <Path d={`M${L - 16} ${Y - 16} L${L + 14} ${Y - 6}`} stroke={NAVY} strokeWidth={6} strokeLinecap="round" />
          <Path d={`M${R + 16} ${Y - 16} L${R - 14} ${Y - 6}`} stroke={NAVY} strokeWidth={6} strokeLinecap="round" />
        </G>
      );
    case 1: // sad: droopy brows, watery eyes, tear
      return (
        <G>
          <Circle cx={L} cy={Y + 2} r={12} fill={NAVY} />
          <Circle cx={R} cy={Y + 2} r={12} fill={NAVY} />
          <Circle cx={L + 3} cy={Y - 2} r={5} fill="#fff" />
          <Circle cx={R + 3} cy={Y - 2} r={5} fill="#fff" />
          <Path d={`M${L - 16} ${Y - 8} L${L + 12} ${Y - 18}`} stroke={NAVY} strokeWidth={5} strokeLinecap="round" />
          <Path d={`M${R + 16} ${Y - 8} L${R - 12} ${Y - 18}`} stroke={NAVY} strokeWidth={5} strokeLinecap="round" />
          <Path d={`M${L - 6} ${Y + 18} Q${L - 12} ${Y + 32} ${L - 6} ${Y + 36} Q${L + 2} ${Y + 32} ${L - 6} ${Y + 18}Z`} fill="#7CC4FF" />
        </G>
      );
  }
}

function Mouth({ level }: { level: MoodLevel }) {
  const cx = 150, y = 160;
  switch (level) {
    case 5:
      return <Path d={`M${cx - 18} ${y} Q${cx} ${y + 30} ${cx + 18} ${y}Z`} fill="#C2334D" stroke={NAVY} strokeWidth={3} strokeLinejoin="round" />;
    case 6: // sly smirk
      return <Path d={`M${cx - 14} ${y + 8} Q${cx + 4} ${y + 20} ${cx + 20} ${y + 2}`} stroke={NAVY} strokeWidth={5} fill="none" strokeLinecap="round" />;
    case 4:
      return <Path d={`M${cx - 16} ${y + 2} Q${cx} ${y + 20} ${cx + 16} ${y + 2}`} stroke={NAVY} strokeWidth={5} fill="none" strokeLinecap="round" />;
    case 3:
      return <Path d={`M${cx - 12} ${y + 8} L${cx + 12} ${y + 8}`} stroke={NAVY} strokeWidth={5} strokeLinecap="round" />;
    case 2:
      return <Path d={`M${cx - 16} ${y + 14} Q${cx} ${y - 2} ${cx + 16} ${y + 14}`} stroke={NAVY} strokeWidth={5} fill="none" strokeLinecap="round" />;
    case 1:
      return <Path d={`M${cx - 16} ${y + 16} Q${cx - 8} ${y + 4} ${cx} ${y + 14} Q${cx + 8} ${y + 4} ${cx + 16} ${y + 16}`} stroke={NAVY} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
  }
}

function Extras({ level }: { level: MoodLevel }) {
  if (level === 5)
    return (
      <G>
        <Path d="M40 60 l6 14 14 6 -14 6 -6 14 -6 -14 -14 -6 14 -6z" fill="#FFD36B" />
        <Path d="M250 50 l5 11 11 5 -11 5 -5 11 -5 -11 -11 -5 11 -5z" fill="#FFD6A5" />
        <Path d="M262 130 c-6 -10 -20 -2 -12 8 l12 10 12 -10 c8 -10 -6 -18 -12 -8z" fill="#FF7A59" />
      </G>
    );
  if (level === 6)
    return (
      <G>
        <Path d="M262 70 c-8 -12 -24 -2 -14 10 l14 12 14 -12 c10 -12 -6 -22 -14 -10z" fill="#FF5C8A" />
        <Path d="M40 100 c-6 -9 -18 -1 -10 8 l10 9 10 -9 c8 -9 -4 -17 -10 -8z" fill="#FF8FB1" />
        <Path d="M250 150 c-5 -8 -15 -1 -8 7 l8 7 8 -7 c7 -8 -3 -14 -8 -7z" fill="#FFB3CB" />
      </G>
    );
  if (level === 4)
    return (
      <G>
        <Path d="M44 70 l5 11 11 5 -11 5 -5 11 -5 -11 -11 -5 11 -5z" fill="#FFD36B" />
      </G>
    );
  if (level === 2)
    return (
      <G fill="#C9C2E8">
        <Circle cx={52} cy={70} r={9} />
        <Circle cx={68} cy={58} r={12} />
        <Circle cx={252} cy={72} r={9} />
        <Circle cx={236} cy={58} r={12} />
      </G>
    );
  if (level === 1)
    return (
      <G>
        <Ellipse cx={150} cy={22} rx={50} ry={16} fill="#A9B4D8" />
        <Ellipse cx={120} cy={26} rx={28} ry={14} fill="#A9B4D8" />
        <Ellipse cx={182} cy={26} rx={30} ry={14} fill="#A9B4D8" />
        <G stroke="#7CC4FF" strokeWidth={4} strokeLinecap="round">
          <Path d="M120 46 l-4 14" />
          <Path d="M150 46 l-4 14" />
          <Path d="M180 46 l-4 14" />
        </G>
      </G>
    );
  return null;
}

function Outfit({ level }: { level: MoodLevel }) {
  const scarf = { 6: '#E25B6A', 5: '#F0C14A', 4: '#7BA4E8', 3: '#CDB4EE', 2: '#C5CAD3', 1: '#C4A484' }[level];
  const hat = level === 2 ? null : scarf;
  return (
    <G>
      {hat && (
        <G>
          <Path d="M108 92 Q150 48 192 92 Q176 78 150 76 Q124 78 108 92Z" fill={hat} />
          {level !== 3 && <Circle cx={150} cy={50} r={9} fill={hat} />}
          {level === 3 && <Ellipse cx={196} cy={78} rx={16} ry={12} fill="#E4D4F8" />}
        </G>
      )}
      <Path d="M112 168 Q150 186 188 168 Q196 188 172 196 Q150 206 128 196 Q104 188 112 168Z" fill={scarf} />
    </G>
  );
}

const FLIP_L = 'M52 170 C20 190 24 232 56 236 C70 214 68 190 52 170Z';
const FLIP_R = 'M248 170 C280 190 276 232 244 236 C230 214 232 190 248 170Z';

function PenguinArt({ level, size = 300, decorated = false }: { level: MoodLevel; size?: number; decorated?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 300 300">
      <Ellipse cx={150} cy={292} rx={70} ry={8} fill="#D5E0F0" opacity={0.7} />
      <Extras level={level} />
      <Ellipse cx={108} cy={286} rx={30} ry={11} fill={ORANGE} />
      <Ellipse cx={192} cy={286} rx={30} ry={11} fill={ORANGE} />
      <Path d="M108 278 L96 284 L120 286Z" fill="#E09030" />
      <Path d="M192 278 L180 286 L204 284Z" fill="#E09030" />
      <Path d={FLIP_L} fill={NAVY} />
      <Path d={FLIP_R} fill={NAVY} />
      <Ellipse cx={150} cy={178} rx={104} ry={110} fill={NAVY} />
      <Ellipse cx={150} cy={206} rx={72} ry={80} fill={BELLY} />
      <Ellipse cx={150} cy={128} rx={78} ry={56} fill={BELLY} />
      <Eyes level={level} />
      <Ellipse cx={92} cy={142} rx={14} ry={8} fill={CHEEK} opacity={level >= 4 ? 0.9 : 0.45} />
      <Ellipse cx={208} cy={142} rx={14} ry={8} fill={CHEEK} opacity={level >= 4 ? 0.9 : 0.45} />
      <Path d="M132 134 Q150 122 168 134 Q160 156 150 158 Q140 156 132 134Z" fill={ORANGE} />
      <Mouth level={level} />
      {decorated && <Outfit level={level} />}
      <Rect x={128} y={232} width={44} height={6} rx={3} fill="#F4F7FB" />
    </Svg>
  );
}

/** Calm idle: a slow breath, float, and sway. `pulse` is a soft pop. */
export default function AnimatedPenguin({ level, size = 300, pulse = 0, decorated = false }: { level: MoodLevel; size?: number; pulse?: number; decorated?: boolean }) {
  return (
    <PenguinIdle pulse={pulse}>
      <PenguinArt level={level} size={size} decorated={decorated} />
    </PenguinIdle>
  );
}
