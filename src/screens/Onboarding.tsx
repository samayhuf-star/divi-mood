import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Penguin from '../components/Penguin';
import { GlowOrbs, SpringPress } from '../motion';
import { Sparkle } from '../components/Icons';
import PersonForm from '../components/PersonForm';
import { C, ESTIMATE, cardShadow, serif } from '../theme';
import { useStore, type Mode, type NewPerson } from '../store';
import { PASTEL_SLIDES, onboardingView, type OnboardingSlide } from '../engine/onboardingFlow';
import type { MoodLevel } from '../engine/cycle';

const LEVEL: Record<OnboardingSlide['id'], MoodLevel> = { meet: 4, moods: 5, cycle: 3 };

const Pill = ({ label, onPress, pale, ghost }: { label: string; onPress: () => void; pale?: boolean; ghost?: boolean }) => (
  <SpringPress block onPress={onPress} accessibilityLabel={label} style={[s.btn, pale && s.pale, ghost && s.ghost]}>
    <Text style={[s.btnTxt, (pale || ghost) && { color: ghost ? C.sub : C.ctaText }]}>{label}</Text>
  </SpringPress>
);

export default function Onboarding({ introOnly, onDone }: { introOnly?: boolean; onDone: (wantsPremium: boolean) => void }) {
  const { finishOnboarding, acceptDisclaimer, completePastelOnboarding } = useStore();
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<Mode>('self');
  const [person, setPerson] = useState<NewPerson | null>(null);
  const { width, height } = useWindowDimensions();
  const peng = Math.min(width * 0.62, height * 0.34, 260);
  const view = onboardingView(step, !!introOnly);

  const finishIntro = () => {
    acceptDisclaimer();
    completePastelOnboarding();
    onDone(false);
  };

  const finish = (premium: boolean) => {
    if (!person) return;
    acceptDisclaimer();
    finishOnboarding(person);
    onDone(premium);
  };

  if (view.kind === 'slide') {
    const slide = PASTEL_SLIDES[Math.min(step, PASTEL_SLIDES.length - 1)];
    const last = !!introOnly && step >= PASTEL_SLIDES.length - 1;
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
          <Pressable style={[s.choice, mode === 'self' && s.choiceOn]} onPress={() => setMode('self')}>
            <Text style={s.choiceTitle}>My own cycle</Text>
            <Text style={s.choiceSub}>Log period, flow, and mood. See gentle cycle estimates.</Text>
          </Pressable>
          <Pressable style={[s.choice, mode === 'partner' && s.choiceOn]} onPress={() => setMode('partner')}>
            <Text style={s.choiceTitle}>Someone I care about</Text>
            <Text style={s.choiceSub}>Answer a few questions. Their penguin shows a likely mood.</Text>
          </Pressable>
        </View>
        <Pill label={view.cta} pale onPress={() => setStep(step + 1)} />
        <Pill label="Back" ghost onPress={() => setStep(step - 1)} />
      </Frame>
    );
  }

  if (view.kind === 'setup') {
    return (
      <Frame>
        <Text style={[s.h1, { fontSize: 30 }]}>{mode === 'partner' ? 'A few quick questions' : view.title}</Text>
        <Text style={s.lead}>{view.body}</Text>
        <PersonForm key={mode} mode={mode} submitLabel="Continue" onSubmit={(p) => { setPerson(p); setStep(step + 1); }} />
      </Frame>
    );
  }

  const partner = mode === 'partner';
  const rows = partner
    ? [
        ['Free forever', 'Today’s mood, the cycle calendar, and logging how they really felt.'],
        ['Divi Plus', 'A 7-day mood forecast with a simple note for each day. 7-day free trial.'],
        ['More people', 'Add more people, each with their own penguin. Each extra person is a small monthly add-on.'],
      ]
    : [
        ['Free forever', 'Calendar, period and flow log, moods, Divi, and your history.'],
        ['Divi Plus', 'A calendar-based estimate meter, mood notes by phase, and a 7-day forecast. 7-day free trial.'],
        ['More people', 'Add more people, each with their own penguin. Each extra person is a small monthly add-on.'],
      ];

  return (
    <Frame>
      <ScrollView contentContainerStyle={{ paddingTop: 12, paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
        <Text style={s.h1}>{view.title}</Text>
        <View style={[s.card, cardShadow]}>
          {rows.map(([t, b]) => (
            <View key={t} style={{ marginBottom: 14 }}>
              <Text style={s.choiceTitle}>{t}</Text>
              <Text style={s.choiceSub}>{b}</Text>
            </View>
          ))}
        </View>
        <View style={[s.card, { backgroundColor: '#F8F1E4' }]}>
          <Text style={s.choiceTitle}>Good to know</Text>
          <Text style={[s.choiceSub, { color: C.ink }]}>
            {partner
              ? `Mood notes are a light-hearted guess from what you entered. People vary from day to day. ${ESTIMATE}`
              : `Divi Mood keeps general wellness estimates on this phone. ${ESTIMATE} It is not a method of birth control.`}
          </Text>
          <Text style={[s.choiceSub, { marginTop: 8 }]}>Your logs stay on this phone. No account and no server.</Text>
        </View>
      </ScrollView>
      <Pill label="Try Divi Plus free for 7 days" onPress={() => finish(true)} />
      <Pill label="Continue with free version" ghost onPress={() => finish(false)} />
    </Frame>
  );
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
  card: { backgroundColor: '#fff', borderRadius: 22, padding: 16, marginTop: 14 },
});
