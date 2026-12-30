import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Notifications from 'expo-notifications';
import Penguin from '../components/Penguin';
import { GlowOrbs, SpringPress } from '../motion';
import { Sparkle } from '../components/Icons';
import Calendar from '../components/Calendar';
import { C, serif } from '../theme';
import { useStore, type Mode, type NewPerson } from '../store';
import {
  MOOD_GOAL_OPTIONS,
  ONBOARDING_STEP_COUNT,
  nextOnboardingStep,
  onboardingStepMeta,
  type MoodGoalId,
} from '../engine/onboardingFlow';
import { trackOnboardingStep } from '../analytics';
import { addDays, diffDays, parse, todayStr, type DateStr, type MoodLevel, DEFAULT_SETTINGS } from '../engine/cycle';
import { messageIdeas } from '../engine/messages';
import { syncOneSignalReminderTags } from '../onesignal';
import { DEFAULT_REMINDER_PREFS } from '../engine/reminders';

const Pill = ({ label, onPress, pale, ghost }: { label: string; onPress: () => void; pale?: boolean; ghost?: boolean }) => (
  <SpringPress block onPress={onPress} accessibilityLabel={label} style={[s.btn, pale && s.pale, ghost && s.ghost]}>
    <Text style={[s.btnTxt, (pale || ghost) && { color: ghost ? C.sub : C.ctaText }]}>{label}</Text>
  </SpringPress>
);

const Stepper = ({ value, unit, min, max, onChange }: { value: number; unit: string; min: number; max: number; onChange: (n: number) => void }) => (
  <View style={s.stepper}>
    <Pressable onPress={() => onChange(Math.max(min, value - 1))} disabled={value <= min} accessibilityLabel="Decrease" style={[s.stepBtn, value <= min && { opacity: 0.35 }]}>
      <Text style={s.stepTxt}>−</Text>
    </Pressable>
    <View style={{ alignItems: 'center', minWidth: 90 }}>
      <Text style={s.stepVal}>{value}</Text>
      <Text style={s.stepUnit}>{unit}</Text>
    </View>
    <Pressable onPress={() => onChange(Math.min(max, value + 1))} disabled={value >= max} accessibilityLabel="Increase" style={[s.stepBtn, value >= max && { opacity: 0.35 }]}>
      <Text style={s.stepTxt}>+</Text>
    </Pressable>
  </View>
);

const PROGRESS_LEVEL: Record<number, MoodLevel> = {
  0: 4, 1: 4, 2: 3, 3: 3, 4: 3, 5: 4, 6: 5, 7: 4, 8: 2, 9: 5,
};

export default function Onboarding({
  onDone,
}: {
  onDone: () => void;
}) {
  const { finishOnboarding, acceptDisclaimer, completePastelOnboarding, onboarded, profiles } = useStore();
  const hasSavedData = onboarded && profiles.length > 0;
  const [step, setStep] = useState(0);
  const [who, setWho] = useState<Mode>('self');
  const [name, setName] = useState('Me');
  const [lastDate, setLastDate] = useState<DateStr>(() => addDays(todayStr(), -10));
  const [month, setMonth] = useState<DateStr>(() => addDays(todayStr(), -10));
  const [skipDate, setSkipDate] = useState(false);
  const [cycle, setCycle] = useState(28);
  const [period, setPeriod] = useState(5);
  const [goals, setGoals] = useState<MoodGoalId[]>(['daily', 'patterns']);
  const [dateErr, setDateErr] = useState('');
  const trackedStep = useRef(-1);
  const { width, height } = useWindowDimensions();
  const peng = Math.min(width * 0.52, height * 0.22, 200);
  const meta = onboardingStepMeta(step);

  useEffect(() => {
    if (trackedStep.current === step) return;
    trackedStep.current = step;
    trackOnboardingStep(meta.index);
  }, [step, meta.index]);

  const advance = () => setStep((s) => nextOnboardingStep(s, 1, hasSavedData));
  const back = () => setStep((s) => nextOnboardingStep(s, -1, hasSavedData));

  const toggleGoal = (id: MoodGoalId) => {
    setGoals((g) => (g.includes(id) ? g.filter((x) => x !== id) : [...g, id]));
  };

  const buildPerson = (): NewPerson => ({
    name: who === 'self' ? (name.trim() || 'Me') : (name.trim() || 'Wifey'),
    mode: who,
    lastPeriod: skipDate ? null : lastDate,
    cycleLength: cycle,
    periodLength: period,
    irregular: false,
  });

  const requestNotifications = async () => {
    if (Platform.OS === 'web') {
      advance();
      return;
    }
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      const granted = status === 'granted';
      syncOneSignalReminderTags({
        periodExpected: granted,
        fertileWindow: granted,
        dailyMood: granted,
      });
      if (granted && Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Divi Mood',
          importance: 4,
        }).catch(() => {});
      }
    } catch { /* user declined */ }
    advance();
  };

  const finishFlow = () => {
    acceptDisclaimer();
    finishOnboarding(buildPerson());
    completePastelOnboarding();
    onDone();
  };

  const skipNotifications = () => {
    syncOneSignalReminderTags({
      periodExpected: DEFAULT_REMINDER_PREFS.periodExpected,
      fertileWindow: DEFAULT_REMINDER_PREFS.fertileWindow,
      dailyMood: DEFAULT_REMINDER_PREFS.dailyLog,
    });
    advance();
  };

  const sampleTips = messageIdeas('luteal', who === 'partner').slice(0, 3);
  const dots = Array.from({ length: ONBOARDING_STEP_COUNT }, (_, i) => i);

  const footer = (primary: string, onPrimary: () => void, showBack = step > 0) => (
    <>
      <Pill label={primary} pale onPress={onPrimary} />
      {showBack && <Pill label="Back" ghost onPress={back} />}
    </>
  );

  let body: React.ReactNode;

  if (meta.kind === 'welcome') {
    body = (
      <View style={s.hero}>
        <View style={{ width: peng * 1.15, height: peng * 1.05, alignItems: 'center', justifyContent: 'center' }}>
          <GlowOrbs width={peng * 1.15} height={peng} />
          <Penguin level={PROGRESS_LEVEL[0]} size={peng} />
        </View>
        <Text style={s.h1}>{meta.title}</Text>
        <Text style={s.lead}>{meta.body}</Text>
      </View>
    );
  } else if (meta.kind === 'who') {
    body = (
      <ScrollView contentContainerStyle={s.scrollBody}>
        <Text style={s.h1}>{meta.title}</Text>
        <Text style={s.lead}>{meta.body}</Text>
        <Pressable style={[s.choice, who === 'self' && s.choiceOn]} onPress={() => { setWho('self'); setName('Me'); }}>
          <Text style={s.choiceTitle}>My own cycle</Text>
          <Text style={s.choiceSub}>Log period, flow, and mood. See gentle cycle estimates.</Text>
        </Pressable>
        <Pressable style={[s.choice, who === 'partner' && s.choiceOn]} onPress={() => { setWho('partner'); setName('Wifey'); }}>
          <Text style={s.choiceTitle}>Someone I care about</Text>
          <Text style={s.choiceSub}>Answer a few questions. Their penguin shows a likely mood.</Text>
        </Pressable>
        <View style={s.card}>
          <Text style={s.q}>Name the penguin</Text>
          <TextInput value={name} onChangeText={setName} maxLength={20} placeholder="Name" placeholderTextColor={C.sub} style={s.input} />
        </View>
      </ScrollView>
    );
  } else if (meta.kind === 'lastPeriod') {
    body = (
      <ScrollView contentContainerStyle={s.scrollBody}>
        <Text style={s.h1}>{meta.title}</Text>
        <Text style={s.lead}>{meta.body}</Text>
        {!skipDate && (
          <Text style={s.sub}>
            {parse(lastDate).toDateString().slice(0, 10)} ({diffDays(todayStr(), lastDate)} days ago)
          </Text>
        )}
        {!!dateErr && <Text style={s.err}>{dateErr}</Text>}
        <View style={[s.card, skipDate ? { opacity: 0.35 } : undefined]} pointerEvents={skipDate ? 'none' : 'auto'}>
          <Calendar
            month={month}
            onMonth={setMonth}
            selected={lastDate}
            onSelect={(d) => {
              if (d <= todayStr()) {
                setSkipDate(false);
                setDateErr('');
                setLastDate(d);
              } else setDateErr('Pick today or an earlier day.');
            }}
            starts={[]}
            flows={{ [lastDate]: 'medium' }}
            moods={{}}
            settings={DEFAULT_SETTINGS}
            hideLegend
          />
        </View>
        <Pressable onPress={() => setSkipDate(!skipDate)} style={{ paddingVertical: 10 }}>
          <Text style={{ color: C.pink, fontWeight: '700' }}>{skipDate ? '✓ ' : ''}{who === 'partner' ? "I don't know yet" : "I don't remember"}</Text>
        </Pressable>
      </ScrollView>
    );
  } else if (meta.kind === 'cycleLength') {
    body = (
      <View style={s.scrollBody}>
        <Text style={s.h1}>{meta.title}</Text>
        <Text style={s.lead}>{meta.body}</Text>
        <Stepper value={cycle} unit="days" min={20} max={45} onChange={setCycle} />
      </View>
    );
  } else if (meta.kind === 'periodLength') {
    body = (
      <View style={s.scrollBody}>
        <Text style={s.h1}>{meta.title}</Text>
        <Text style={s.lead}>{meta.body}</Text>
        <Stepper value={period} unit="days" min={1} max={10} onChange={setPeriod} />
      </View>
    );
  } else if (meta.kind === 'moodGoals') {
    body = (
      <ScrollView contentContainerStyle={s.scrollBody}>
        <Text style={s.h1}>{meta.title}</Text>
        <Text style={s.lead}>{meta.body}</Text>
        {MOOD_GOAL_OPTIONS.map((opt) => {
          const on = goals.includes(opt.id);
          return (
            <Pressable key={opt.id} style={[s.choice, on && s.choiceOn]} onPress={() => toggleGoal(opt.id)}>
              <Text style={s.choiceTitle}>{opt.label}</Text>
              <Text style={s.choiceSub}>{opt.body}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    );
  } else if (meta.kind === 'partnerTips') {
    body = (
      <ScrollView contentContainerStyle={s.scrollBody}>
        <Text style={s.h1}>{meta.title}</Text>
        <Text style={s.lead}>{meta.body}</Text>
        {sampleTips.map((m) => (
          <View key={m} style={s.tipCard}>
            <Text style={s.tipMsg}>{m}</Text>
          </View>
        ))}
      </ScrollView>
    );
  } else if (meta.kind === 'valueProps') {
    body = (
      <ScrollView contentContainerStyle={s.scrollBody}>
        <Text style={s.h1}>{meta.title}</Text>
        <Text style={s.lead}>{meta.body}</Text>
        <View style={s.card}>
          <Text style={s.choiceTitle}>Always free</Text>
          <Text style={s.choiceSub}>Period logging, moods, journal, calendar, one person, gentle default reminders.</Text>
        </View>
        <View style={[s.card, { borderColor: '#8EAAE8', borderWidth: 1.5 }]}>
          <Text style={s.choiceTitle}>Divi Mood Pro</Text>
          <Text style={s.choiceSub}>Insights, history, custom reminders, themes, CSV export, up to five people.</Text>
        </View>
      </ScrollView>
    );
  } else if (meta.kind === 'notifications') {
    body = (
      <View style={[s.scrollBody, { alignItems: 'center' }]}>
        <Penguin level={2} size={peng * 0.9} />
        <Text style={s.h1}>{meta.title}</Text>
        <Text style={s.lead}>{meta.body}</Text>
      </View>
    );
  } else {
    body = (
      <View style={[s.scrollBody, { alignItems: 'center' }]}>
        <Penguin level={5} size={peng} />
        <Text style={s.h1}>{meta.title}</Text>
        <Text style={s.lead}>{meta.body}</Text>
      </View>
    );
  }

  const primaryAction = () => {
    if (meta.kind === 'welcome') advance();
    else if (meta.kind === 'who' || meta.kind === 'lastPeriod' || meta.kind === 'cycleLength' || meta.kind === 'periodLength') advance();
    else if (meta.kind === 'moodGoals') advance();
    else if (meta.kind === 'partnerTips' || meta.kind === 'valueProps') advance();
    else if (meta.kind === 'notifications') void requestNotifications();
    else finishFlow();
  };

  const primaryLabel = meta.kind === 'notifications' ? meta.cta : meta.kind === 'finish' ? meta.cta : `${meta.cta}${meta.kind === 'welcome' ? '  →' : ''}`;

  return (
    <LinearGradient colors={['#E4EEF8', '#EEF3FB', '#F7F3FB']} style={{ flex: 1 }}>
      <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
        <View style={s.top}>
          <Sparkle />
          <Text style={s.brand}>Divi Mood</Text>
          <Text style={s.stepCount}>{meta.index}/{ONBOARDING_STEP_COUNT}</Text>
        </View>
        <View style={{ flex: 1 }}>{body}</View>
        <View style={s.dots}>
          {dots.map((i) => <View key={i} style={[s.dot, i === step && s.dotOn]} />)}
        </View>
        {footer(primaryLabel, primaryAction, step > 0)}
        {meta.kind === 'notifications' && (
          <Pressable onPress={skipNotifications} style={{ alignItems: 'center', paddingVertical: 8 }}>
            <Text style={{ color: C.sub, fontWeight: '700' }}>Not now</Text>
          </Pressable>
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, paddingHorizontal: 22, paddingBottom: 12 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 6 },
  brand: { color: C.sub, fontSize: 16, fontWeight: '600', flex: 1, marginLeft: 8 },
  stepCount: { color: C.sub, fontSize: 13, fontWeight: '700' },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollBody: { flexGrow: 1, paddingTop: 8, paddingBottom: 8 },
  h1: { ...serif, fontSize: 32, color: C.ink, textAlign: 'center' },
  lead: { color: C.sub, fontSize: 16, textAlign: 'center', marginTop: 10, lineHeight: 22, paddingHorizontal: 4 },
  sub: { color: C.sub, fontSize: 14, textAlign: 'center', marginTop: 8 },
  err: { color: '#E5484D', fontWeight: '700', textAlign: 'center', marginTop: 8 },
  dots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 8, marginBottom: 4 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#D5DEEE' },
  dotOn: { backgroundColor: C.solid, width: 18 },
  btn: { backgroundColor: C.solid, borderRadius: 28, paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  pale: { backgroundColor: C.cta },
  ghost: { backgroundColor: 'transparent' },
  btnTxt: { color: '#fff', fontSize: 17, fontWeight: '700' },
  choice: { backgroundColor: '#fff', borderRadius: 22, padding: 18, marginTop: 12, borderWidth: 2, borderColor: 'transparent' },
  choiceOn: { borderColor: C.solid },
  choiceTitle: { fontSize: 17, fontWeight: '800', color: C.ink },
  choiceSub: { fontSize: 14, color: C.sub, marginTop: 4, lineHeight: 20 },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 14, marginTop: 12 },
  q: { fontSize: 15, fontWeight: '800', color: C.ink },
  input: { marginTop: 10, borderWidth: 1, borderColor: '#D5DEEE', borderRadius: 14, padding: 12, fontSize: 16, color: C.ink },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20, marginTop: 24 },
  stepBtn: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  stepTxt: { fontSize: 28, fontWeight: '300', color: C.ink },
  stepVal: { fontSize: 42, fontWeight: '800', color: C.ink },
  stepUnit: { color: C.sub, fontWeight: '700' },
  tipCard: { backgroundColor: '#fff', borderRadius: 16, padding: 14, marginTop: 10 },
  tipMsg: { fontSize: 15, color: C.ink, lineHeight: 21, fontWeight: '600' },
});