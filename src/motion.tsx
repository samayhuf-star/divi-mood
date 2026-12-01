import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

export function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (alive) setReduce(v); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => { alive = false; sub.remove(); };
  }, []);
  return reduce;
}

/** Gentle press scale. Still when Reduce Motion is on. */
export function SpringPress({
  onPress, disabled, style, children, accessibilityLabel, accessibilityRole, block,
}: {
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'tab';
  /** Stretch to the parent width. Use for full-width pills. */
  block?: boolean;
}) {
  const reduce = useReduceMotion();
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityRole ?? 'button'}
      onPress={onPress}
      onPressIn={() => {
        if (reduce || disabled) return;
        // Reanimated shared values are written on purpose.
        // eslint-disable-next-line react-hooks/immutability
        scale.value = withSpring(0.96, { damping: 16, stiffness: 380 });
      }}
      onPressOut={() => {
        if (reduce) return;
        // eslint-disable-next-line react-hooks/immutability
        scale.value = withSpring(1, { damping: 14, stiffness: 280 });
      }}
      style={block ? { alignSelf: 'stretch' } : undefined}
    >
      <Animated.View style={[style, anim]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

/** Continuous breathe, float, and sway. About a 3.6s cycle. */
export function PenguinIdle({ children, pulse = 0 }: { children: ReactNode; pulse?: number }) {
  const reduce = useReduceMotion();
  const t = useSharedValue(0);
  const pop = useSharedValue(1);
  useEffect(() => {
    if (reduce) { cancelAnimation(t); t.value = 0; return; }
    t.value = 0;
    t.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(t);
  }, [reduce, t]);
  useEffect(() => {
    if (!pulse || reduce) return;
    pop.value = 1.05;
    pop.value = withSpring(1, { damping: 12, stiffness: 220 });
  }, [pulse, reduce, pop]);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: -7 * t.value },
      { rotate: `${(t.value * 2 - 1) * 2.1}deg` },
      { scale: (1 + 0.02 * t.value) * pop.value },
    ],
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

function Orb({ x, y, size, delay, tint }: { x: number; y: number; size: number; delay: number; tint: string }) {
  const reduce = useReduceMotion();
  const p = useSharedValue(0);
  useEffect(() => {
    if (reduce) { cancelAnimation(p); p.value = 0; return; }
    p.value = withDelay(delay, withRepeat(withTiming(1, { duration: 3400, easing: Easing.inOut(Easing.sin) }), -1, false));
    return () => cancelAnimation(p);
  }, [reduce, delay, p]);
  const style = useAnimatedStyle(() => ({
    opacity: reduce ? 0 : 0.45 * Math.sin(p.value * Math.PI),
    transform: [{ translateY: -18 * p.value }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: size / 2, backgroundColor: tint }, style]}
    />
  );
}

/** Two to four soft orbs that fade 0 → 45% → 0 while drifting up. */
export function GlowOrbs({ width, height }: { width: number; height: number }) {
  const spots = [
    { x: width * 0.16, y: height * 0.38, s: 26, d: 0, tint: 'rgba(255,255,255,1)' },
    { x: width * 0.7, y: height * 0.28, s: 20, d: 500, tint: 'rgba(214,228,255,1)' },
    { x: width * 0.62, y: height * 0.58, s: 16, d: 1100, tint: 'rgba(255,255,255,1)' },
    { x: width * 0.28, y: height * 0.2, s: 14, d: 200, tint: 'rgba(232,220,255,1)' },
  ];
  return (
    <>
      {spots.map((s, i) => <Orb key={i} x={s.x} y={s.y} size={s.s} delay={s.d} tint={s.tint} />)}
    </>
  );
}

/** Slow glow behind Divi on Home. */
export function SoftGlow({ size }: { size: number }) {
  const reduce = useReduceMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduce) { cancelAnimation(t); t.value = 0; return; }
    t.value = withRepeat(withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(t);
  }, [reduce, t]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.28 + 0.22 * t.value,
    transform: [{ scale: 1 + 0.06 * t.value }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{
        position: 'absolute',
        width: size,
        height: size * 0.72,
        borderRadius: size,
        backgroundColor: '#D5E4FA',
      }, style]}
    />
  );
}
