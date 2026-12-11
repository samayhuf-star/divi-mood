import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import HomeScene from '../components/HomeScene';
import { HeaderActions } from '../components/HeaderActions';
import { Flower } from '../components/Icons';
import { SpringPress } from '../motion';
import { C, ESTIMATE, cardShadow, serif } from '../theme';
import { MOODS, PHASE_BLURB, PHASE_LABEL, PHASE_TIPS, cycleInfoFor, expectedMood, todayStr, type MoodLevel } from '../engine/cycle';
import { useStore } from '../store';
import { useMoodSounds } from '../sound';
import { greeting, weekdayLetters } from '../format';
import { MOOD_STYLE } from '../moodStyle';
import ShareScreen from './ShareScreen';
import { lateStatus } from '../engine/late';

export default function Home({
  tipsOn, onTips, onInvite, onCalendar, onMood,
}: {
  tipsOn: boolean;
  onTips: () => void;
  onInvite: () => void;
  onCalendar: () => void;
  onMood: () => void;
}) {
  const { periodStarts, moods, settings, name, mode, profiles, activeId, switchProfile } = useStore();
  const today = todayStr();
  const logged = moods[today];
  const info = cycleInfoFor(today, periodStarts, settings);
  const face: MoodLevel = logged ?? (info ? expectedMood(info.phase) : 4);
  const look = MOOD_STYLE[face];
  const mood = MOODS.find((m) => m.level === face)!;
  const play = useMoodSounds();
  const [pulse, setPulse] = useState(0);
  const [shareOpen, setShareOpen] = useState(false);
  const first = useRef(true);
  const { height, width } = useWindowDimensions();
  const peng = Math.min(width * 0.56, height < 700 ? 168 : height * 0.28, 250);
  const late = lateStatus(today, periodStarts, settings);
  const week = weekdayLetters();

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    play(face);
    setPulse((n) => n + 1);
  }, [face, activeId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={{ flex: 1 }}>
      <ShareScreen visible={shareOpen} who={mode === 'self' ? 'You are' : name} level={face} onClose={() => setShareOpen(false)} />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.top}>
          <Text style={s.hello} numberOfLines={1}>{greeting()}  ♡</Text>
          <HeaderActions tipsOn={tipsOn} onTips={onTips} onInvite={onInvite} />
        </View>
        {profiles.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 8 }}>
            {profiles.map((p) => (
              <Pressable key={p.id} onPress={() => switchProfile(p.id)} style={[s.who, p.id === activeId && s.whoOn]} accessibilityLabel={`Switch to ${p.name}`}>
                <Text style={[s.whoTxt, p.id === activeId && { color: '#fff' }]} numberOfLines={1}>{p.name}</Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
        {late?.late && (
          <View style={s.late}>
            <Text style={s.lateTxt}>About {late.daysLate} days past the estimated date. {ESTIMATE}</Text>
          </View>
        )}
        <Pressable style={s.scene} onPress={() => { play(face); setPulse((n) => n + 1); }} accessibilityLabel="Divi">
          <HomeScene level={face} size={peng} pulse={pulse} />
        </Pressable>
        <View style={s.moodRow}>
          <Text style={s.mood} numberOfLines={1}>{mood.name}</Text>
          <Text style={s.wave}>{look.mark}</Text>
        </View>
        <Text style={s.line}>{look.line}</Text>
        {!logged && <Text style={s.est}>{info ? `A likely mood for today. ${ESTIMATE}` : 'Log a period to see a likely mood.'}</Text>}
        <SpringPress block onPress={onMood} accessibilityLabel="How are you feeling?" style={[s.feel, cardShadow]}>
          <Text style={s.feelTxt}>How are you feeling?</Text>
          <Text style={s.feelChev}>›</Text>
        </SpringPress>
        <Pressable onPress={() => setShareOpen(true)} accessibilityLabel="Share today's mood" style={{ alignSelf: 'center', marginTop: 10 }}>
          <Text style={s.link}>Share today&apos;s mood</Text>
        </Pressable>

        <View style={[s.card, cardShadow]}>
          <View style={s.cardTop}>
            <Text style={s.cardTitle}>Your cycle</Text>
            <Pressable onPress={onCalendar} accessibilityLabel="View calendar" hitSlop={8}>
              <Text style={s.link}>View calendar  ›</Text>
            </Pressable>
          </View>
          <View style={s.phaseRow} accessibilityLabel={info ? `Day ${info.cycleDay}, ${PHASE_LABEL[info.phase]}` : 'Cycle phase'}>
            <Flower />
            <View style={{ flex: 1 }}>
              <Text style={s.phaseK}>{info ? PHASE_LABEL[info.phase].toUpperCase() : 'CYCLE'}</Text>
              <Text style={s.phaseD}>{info ? `Day ${info.cycleDay} · ${PHASE_LABEL[info.phase]}` : 'Waiting for a period'}</Text>
              <Text style={s.phaseS}>{info ? PHASE_TIPS[info.phase] : 'Log a start date and Divi will sketch the month.'}</Text>
              {info && <Text style={s.phaseBlurb}>{PHASE_BLURB[info.phase]}</Text>}
            </View>
          </View>
          <View style={s.week}>
            {week.map((d) => {
              const on = d.date === today;
              return (
                <View key={d.date} style={s.weekCol}>
                  <Text style={s.dow}>{d.letter}</Text>
                  <View style={[s.day, on && s.dayOn]}>
                    <Text style={[s.dayTxt, on && { color: '#fff' }]}>{d.day}</Text>
                  </View>
                  <View style={[s.dot, on && { backgroundColor: '#F4A8C0' }]} />
                </View>
              );
            })}
          </View>
          <Text style={s.fine}>{ESTIMATE}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 18 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6 },
  hello: { ...serif, fontSize: 28, color: C.ink, flex: 1, marginRight: 8 },
  who: { backgroundColor: '#fff', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  whoOn: { backgroundColor: C.solid },
  whoTxt: { fontWeight: '700', color: C.ink, fontSize: 13 },
  late: { backgroundColor: '#FDE8EE', borderRadius: 14, padding: 10, marginBottom: 6 },
  lateTxt: { color: '#8E4A5C', fontWeight: '700', fontSize: 13, lineHeight: 18 },
  scene: { alignItems: 'center', marginTop: 4 },
  moodRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4 },
  mood: { ...serif, fontSize: 34, color: C.ink, flexShrink: 1 },
  wave: { fontSize: 22, color: C.sub },
  line: { textAlign: 'center', color: C.sub, fontSize: 16, marginTop: 4 },
  est: { textAlign: 'center', color: C.sub, fontSize: 12, marginTop: 4, paddingHorizontal: 12 },
  feel: { marginTop: 16, backgroundColor: '#fff', borderRadius: 28, paddingVertical: 16, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  feelTxt: { color: C.ink, fontSize: 16, fontWeight: '600' },
  feelChev: { color: C.sub, fontSize: 22, marginTop: -2 },
  link: { color: C.sub, fontWeight: '600' },
  card: { marginTop: 14, backgroundColor: '#FBF7FA', borderRadius: 26, padding: 16 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontWeight: '700', color: C.ink, fontSize: 16 },
  phaseRow: { flexDirection: 'row', gap: 12, marginTop: 14, alignItems: 'center' },
  phaseK: { color: '#D48AA0', fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  phaseD: { ...serif, fontSize: 20, color: C.ink, marginTop: 2 },
  phaseS: { color: C.sub, marginTop: 2, lineHeight: 18 },
  phaseBlurb: { color: C.sub, marginTop: 4, fontSize: 12 },
  week: { flexDirection: 'row', marginTop: 14 },
  weekCol: { flex: 1, alignItems: 'center', gap: 6 },
  dow: { color: C.sub, fontSize: 11, fontWeight: '700' },
  day: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: '#F4A8C0' },
  dayTxt: { color: C.ink, fontWeight: '700', fontSize: 13 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#F4C2D2' },
  fine: { color: C.sub, fontSize: 11, marginTop: 10, textAlign: 'center' },
});
