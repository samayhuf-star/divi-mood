import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { C, cardShadow, serif } from '../theme';
import { TOUR_STEPS, TOUR_VERSION, nextTourStep, type TourStep } from '../engine/tour';

const SEEN_KEY = 'divi-tour-seen';
const TAB_ORDER: TourStep['tab'][] = ['home', 'calendar', 'journal', 'partner', 'settings'];

/** Shows the walkthrough once after setup. replay() starts it again from Settings. */
export function useTour(enabled: boolean) {
  const [step, setStep] = useState<number | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    AsyncStorage.getItem(SEEN_KEY)
      .then((v) => { if (live && Number(v) !== TOUR_VERSION) setStep(0); })
      .catch(() => {});
    return () => { live = false; };
  }, [enabled]);
  const finish = useCallback(() => {
    setStep(null);
    AsyncStorage.setItem(SEEN_KEY, String(TOUR_VERSION)).catch(() => {});
  }, []);
  const next = useCallback(() => {
    setStep((i) => {
      if (i === null) return null;
      const n = nextTourStep(i);
      if (n === 'done') { AsyncStorage.setItem(SEEN_KEY, String(TOUR_VERSION)).catch(() => {}); return null; }
      return n;
    });
  }, []);
  const replay = useCallback(() => setStep(0), []);
  return { step, next, finish, replay };
}

/** Dimmed overlay with a card that points at one tab of the bottom bar. Skip ends it any time. */
export default function AppTour({ step, onNext, onSkip }: { step: number; onNext: () => void; onSkip: () => void }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const item = TOUR_STEPS[step];
  const last = step === TOUR_STEPS.length - 1;
  const barInner = width - 28 - 8;
  const index = TAB_ORDER.indexOf(item.tab);
  const cx = 14 + 4 + (barInner / TAB_ORDER.length) * (index + 0.5);
  const barBottom = insets.bottom + 8;
  const ring = 54;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none" accessibilityViewIsModal>
      <View style={[StyleSheet.absoluteFill, s.dim]} />
      <View pointerEvents="none" style={[s.ring, { width: ring, height: ring, borderRadius: ring / 2, left: cx - ring / 2, bottom: barBottom + 4 }]} />
      <View style={[s.card, cardShadow, { bottom: barBottom + 78 }]}>
        <Text style={s.count}>{step + 1} of {TOUR_STEPS.length}</Text>
        <Text style={s.title}>{item.title}</Text>
        <Text style={s.body}>{item.body}</Text>
        <View style={s.row}>
          {!last ? (
            <Pressable onPress={onSkip} hitSlop={10} accessibilityRole="button" accessibilityLabel="Skip tour"><Text style={s.skip}>Skip</Text></Pressable>
          ) : <View />}
          <Pressable onPress={onNext} style={s.next} accessibilityRole="button" accessibilityLabel={last ? 'Finish tour' : 'Next tip'}>
            <Text style={s.nextTxt}>{last ? 'Got it' : 'Next'}</Text>
          </Pressable>
        </View>
      </View>
      <View pointerEvents="none" style={[s.arrow, { left: cx - 10, bottom: barBottom + 66 }]} />
    </View>
  );
}

const s = StyleSheet.create({
  dim: { backgroundColor: 'rgba(27,39,68,0.45)' },
  ring: { position: 'absolute', borderWidth: 3, borderColor: '#fff', backgroundColor: 'rgba(255,255,255,0.18)' },
  card: { position: 'absolute', left: 18, right: 18, backgroundColor: '#fff', borderRadius: 22, padding: 18 },
  arrow: { position: 'absolute', width: 20, height: 20, backgroundColor: '#fff', transform: [{ rotate: '45deg' }] },
  count: { color: C.sub, fontSize: 12, fontWeight: '700', letterSpacing: 0.3 },
  title: { ...serif, color: C.ink, fontSize: 24, marginTop: 4 },
  body: { color: C.ink, fontSize: 15, lineHeight: 22, marginTop: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  skip: { color: C.sub, fontWeight: '700', fontSize: 15 },
  next: { backgroundColor: C.solid, borderRadius: 18, paddingVertical: 10, paddingHorizontal: 22 },
  nextTxt: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
