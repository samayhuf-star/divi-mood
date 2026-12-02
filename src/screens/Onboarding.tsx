import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Penguin from '../components/Penguin';
import { GlowOrbs, SpringPress } from '../motion';
import { Sparkle } from '../components/Icons';
import PersonForm from '../components/PersonForm';
import { C, serif } from '../theme';
import { useStore, type Mode } from '../store';
import { PASTEL_SLIDES, onboardingView, type OnboardingSlide } from '../engine/onboardingFlow';
import type { MoodLevel } from '../engine/cycle';

const LEVEL: Record<OnboardingSlide['id'], MoodLevel> = { meet: 4, moods: 5, cycle: 3 };

const Pill = ({ label, onPress, pale, ghost }: { label: string; onPress: () => void; pale?: boolean; ghost?: boolean }) => (
  <SpringPress block onPress={onPress} accessibilityLabel={label} style={[s.btn, pale && s.pale, ghost && s.ghost]}>
    <Text style={[s.btnTxt, (pale || ghost) && { color: ghost ? C.sub : C.ctaText }]}>{label}</Text>
  </SpringPress>
);

export default function Onboarding({ phase = 'slides', onDone }: { phase?: 'slides' | 'setup'; onDone: (wantsPremium: boolean) => void }) {
  const { finishOnboarding, acceptDisclaimer, completePastelOnboarding } = useStore();
  const [step, setStep] = useState(phase === 'setup' ? PASTEL_SLIDES.length : 0);
  const [who, setWho] = useState<Mode>('self');
  const { width, height } = useWindowDimensions();
  const peng = Math.min(width * 0.62, height * 0.34, 260);
  const view = onboardingView(step, phase === 'slides');

  const finishIntro = () => {
    acceptDisclaimer();
    completePastelOnboarding();
    onDone(false);
  };

  if (view.kind === 'slide') {
    const slide = PASTEL_SLIDES[Math.min(step, PASTEL_SLIDES.length - 1)];
    const last = step >= PASTEL_SLIDES.length - 1;
    return (
      <LinearGradient colors={['#E4EEF8', '#EEF3FB', '#F7F3FB']} style={{ flex: 1 }}>
        <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
          <View style={s.top}>
            <Sparkle />
            <Text style={s.brand}>Divi Mood</Text>
          </View>
          <View style={s.hero}>
            <View style={{ width: peng * 1.15, height: peng * 1.05, alignItems: 'center', justifyContent: 'center' }}>
              <GlowOrbs width={peng * 1.15} height={peng} />
              <Penguin level={LEVEL[slide.id]} size={peng} />
            </View>
            <Text style={s.h1}>{view.title}</Text>
            <Text style={s.lead}>{view.body}</Text>
            <View style={s.dots}>
              {PASTEL_SLIDES.map((item, i) => <View key={item.id} style={[s.dot, i === Math.min(step, PASTEL_SLIDES.length - 1) && s.dotOn]} />)}
            </View>
          </View>
          <Pill
            label={last ? 'Get started  →' : `${view.cta}${slide.id === 'meet' ? '  →' : ''}`}
            pale
            onPress={() => { if (last) finishIntro(); else setStep(step + 1); }}
          />
          {step > 0 && <Pill label="Back" ghost onPress={() => setStep(step - 1)} />}
        </SafeAreaView>
      </LinearGradient>
    );
  }

  if (view.kind === 'who') {
    return (
      <Frame>
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Text style={s.h1}>{view.title}</Text>
          <Text style={s.lead}>{view.body}</Text>
          <Pressable style={[s.choice, who === 'self' && s.choiceOn]} onPress={() => setWho('self')}>
            <Text style={s.choiceTitle}>My own cycle</Text>
            <Text style={s.choiceSub}>Log period, flow, and mood. See gentle cycle estimates.</Text>
          </Pressable>
          <Pressable style={[s.choice, who === 'partner' && s.choiceOn]} onPress={() => setWho('partner')}>
            <Text style={s.choiceTitle}>Someone I care about</Text>
            <Text style={s.choiceSub}>Answer a few questions. Their penguin shows a likely mood.</Text>
          </Pressable>
        </View>
        <Pill label={view.cta} pale onPress={() => setStep(step + 1)} />
        {phase !== 'setup' && <Pill label="Back" ghost onPress={() => setStep(step - 1)} />}
      </Frame>
    );
  }

  if (view.kind === 'setup') {
    return (
      <Frame>
        <Text style={[s.h1, { fontSize: 30 }]}>{who === 'partner' ? 'A few quick questions' : view.title}</Text>
        <Text style={s.lead}>{view.body}</Text>
        <PersonForm key={who} mode={who} submitLabel="Continue" onSubmit={(p) => { acceptDisclaimer(); finishOnboarding(p); onDone(false); }} />
      </Frame>
    );
  }

  return null;
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <LinearGradient colors={['#E4EEF8', '#F4F7FB', '#F7F3FB']} style={{ flex: 1 }}>
      <SafeAreaView style={s.safe} edges={['top', 'bottom']}>{children}</SafeAreaView>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, paddingHorizontal: 22, paddingBottom: 12 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 6 },
  brand: { color: C.sub, fontSize: 16, fontWeight: '600' },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  h1: { ...serif, fontSize: 36, color: C.ink, textAlign: 'center' },
  lead: { color: C.sub, fontSize: 16, textAlign: 'center', marginTop: 10, lineHeight: 22, paddingHorizontal: 12 },
  dots: { flexDirection: 'row', gap: 8, marginTop: 16 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#D5DEEE' },
  dotOn: { backgroundColor: C.solid, width: 22 },
  btn: { backgroundColor: C.solid, borderRadius: 28, paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  pale: { backgroundColor: C.cta },
  ghost: { backgroundColor: 'transparent' },
  btnTxt: { color: '#fff', fontSize: 17, fontWeight: '700' },
  choice: { backgroundColor: '#fff', borderRadius: 22, padding: 18, marginTop: 12, borderWidth: 2, borderColor: 'transparent' },
  choiceOn: { borderColor: C.solid },
  choiceTitle: { fontSize: 17, fontWeight: '800', color: C.ink },
  choiceSub: { fontSize: 14, color: C.sub, marginTop: 4, lineHeight: 20 },
});
