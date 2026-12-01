import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';
import Penguin from './Penguin';
import { GlowOrbs, SoftGlow } from '../motion';
import type { MoodLevel } from '../engine/cycle';

/** Divi on a pastel cloud, with a soft glow and drifting orbs. */
export default function HomeScene({ level, size, pulse }: { level: MoodLevel; size: number; pulse: number }) {
  const sceneW = size * 1.55;
  const sceneH = size * 1.05;
  return (
    <View style={{ width: sceneW, height: sceneH, alignItems: 'center', justifyContent: 'flex-end' }}>
      <GlowOrbs width={sceneW} height={sceneH} />
      <Leaf side="left" />
      <Leaf side="right" />
      <View style={{ position: 'absolute', bottom: size * 0.22 }}>
        <SoftGlow size={size * 0.92} />
      </View>
      <Cloud width={size * 1.35} />
      <View style={{ position: 'absolute', bottom: size * 0.16 }}>
        <Penguin level={level} size={size} pulse={pulse} />
      </View>
    </View>
  );
}

function Cloud({ width }: { width: number }) {
  const height = width * 0.42;
  return (
    <Svg width={width} height={height} viewBox="0 0 300 120">
      <Ellipse cx={150} cy={86} rx={128} ry={30} fill="#E7E4F4" opacity={0.55} />
      <Ellipse cx={92} cy={70} rx={62} ry={36} fill="#FFFFFF" />
      <Ellipse cx={168} cy={62} rx={78} ry={40} fill="#FBF8FF" />
      <Ellipse cx={214} cy={74} rx={58} ry={32} fill="#FFFFFF" />
      <Ellipse cx={150} cy={84} rx={100} ry={28} fill="#FFFFFF" />
    </Svg>
  );
}

function Leaf({ side }: { side: 'left' | 'right' }) {
  const flip = side === 'right';
  return (
    <View style={[leaf.wrap, flip ? { right: 0, transform: [{ scaleX: -1 }] } : { left: 0 }]} pointerEvents="none">
      <Svg width={72} height={88} viewBox="0 0 72 88">
        <Path d="M18 78 C20 50 28 36 48 18" stroke="#C9B6E4" strokeWidth={1.4} fill="none" />
        <Path d="M30 58 C18 50 16 38 26 30 C34 40 38 50 30 58Z" fill="#E4D4F4" />
        <Path d="M38 46 C28 36 30 22 42 16 C46 30 46 40 38 46Z" fill="#F3D5E4" />
        <Path d="M26 70 C16 64 14 52 22 46 C30 56 32 64 26 70Z" fill="#E7D2F0" />
      </Svg>
    </View>
  );
}

const leaf = StyleSheet.create({
  wrap: { position: 'absolute', bottom: 28, opacity: 0.95 },
});
