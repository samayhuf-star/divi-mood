import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { HeaderActions } from '../components/HeaderActions';
import { C, ESTIMATE, cardShadow, serif } from '../theme';
import { MOODS, todayStr, type MoodLevel } from '../engine/cycle';
import { useStore } from '../store';
import { niceDate } from '../format';
import { MOOD_STYLE } from '../moodStyle';
import { NativeAdCard } from '../ads/NativeAdCard';

export default function Journal({
  tipsOn, onTips, onInvite, onMood, premium,
}: {
  tipsOn: boolean;
  onTips: () => void;
  onInvite: () => void;
  onMood: () => void;
  /** Active Pro entitlement — Pro users never see the native ad. */
  premium?: boolean;
}) {
  const { moods, notes, setNote, setMood, name } = useStore();
  const today = todayStr();
  const [day, setDay] = useState(today);
  const [draft, setDraft] = useState(notes[today] ?? '');

  const days = useMemo(() => {
    const keys = new Set([...Object.keys(moods), ...Object.keys(notes), today]);
    return [...keys].sort().reverse();
  }, [moods, notes, today]);

  const open = (d: string) => {
    setDay(d);
    setDraft(notes[d] ?? '');
  };

  return (
    <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <View style={s.top}>
        <View style={{ flex: 1 }}>
          <Text style={s.h}>Journal</Text>
          <Text style={s.sub}>{name}&apos;s moods and notes stay on this phone.</Text>
        </View>
        <HeaderActions tipsOn={tipsOn} onTips={onTips} onInvite={onInvite} />
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.k}>{day === today ? 'Today' : niceDate(day)}</Text>
        <View style={s.chips}>
          {MOODS.map((m) => {
            const on = moods[day] === m.level;
            const future = day > today;
            return (
              <Pressable
                key={m.level}
                disabled={future}
                onPress={() => setMood(day, on ? null : m.level as MoodLevel)}
                style={[s.chip, { backgroundColor: on ? MOOD_STYLE[m.level].bg : '#F7F8FC', borderColor: on ? MOOD_STYLE[m.level].accent : 'transparent' }]}
              >
                <Text style={{ fontSize: 14 }}>{MOOD_STYLE[m.level].mark}</Text>
                <Text style={[s.chipTxt, on && { color: MOOD_STYLE[m.level].accent }]} numberOfLines={1}>{m.short}</Text>
              </Pressable>
            );
          })}
        </View>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="A few words about the day"
          placeholderTextColor={C.sub}
          multiline
          style={s.input}
        />
        <Pressable
          style={s.save}
          onPress={() => setNote(day, draft)}
          accessibilityLabel="Save journal note"
        >
          <Text style={s.saveTxt}>Save note</Text>
        </Pressable>
        {day !== today && (
          <Pressable onPress={() => open(today)} style={{ marginTop: 8 }}><Text style={s.link}>Back to today</Text></Pressable>
        )}
        {day === today && (
          <Pressable onPress={onMood} style={{ marginTop: 8 }} accessibilityLabel="Open mood picker"><Text style={s.link}>Open the mood cards</Text></Pressable>
        )}
      </View>

      <Text style={s.section}>Earlier days</Text>
      {days.filter((d) => d !== day).length === 0 && <Text style={s.empty}>Logged moods and notes will gather here.</Text>}
      {days.filter((d) => d !== day).map((d, i) => {
        const level = moods[d];
        const mood = level ? MOODS.find((m) => m.level === level) : null;
        return (
          <React.Fragment key={d}>
            <Pressable onPress={() => open(d)} style={[s.row, cardShadow]}>
              <Text style={s.when}>{d === today ? 'Today' : niceDate(d)}</Text>
              <Text style={s.what} numberOfLines={1}>{mood ? mood.name : 'Note'}{notes[d] ? ` · ${notes[d]}` : ''}</Text>
            </Pressable>
            {i === 0 && <NativeAdCard entitled={premium ?? false} historyCount={days.filter((x) => x !== day).length} />}
          </React.Fragment>
        );
      })}
      <Text style={s.fine}>{ESTIMATE}</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 18, paddingBottom: 28 },
  top: { flexDirection: 'row', alignItems: 'flex-start', paddingTop: 8, gap: 8 },
  h: { ...serif, fontSize: 36, color: C.ink },
  sub: { color: C.sub, marginTop: 4, lineHeight: 20 },
  card: { backgroundColor: '#fff', borderRadius: 22, padding: 16, marginTop: 14 },
  k: { fontWeight: '800', color: C.ink, fontSize: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { width: '31%', borderRadius: 14, paddingVertical: 8, alignItems: 'center', borderWidth: 1.5, gap: 2 },
  chipTxt: { fontSize: 11, fontWeight: '700', color: C.ink },
  input: { marginTop: 12, minHeight: 80, borderRadius: 16, backgroundColor: '#F7F8FC', padding: 12, color: C.ink, fontSize: 15, textAlignVertical: 'top' },
  save: { marginTop: 10, backgroundColor: C.cta, borderRadius: 18, paddingVertical: 12, alignItems: 'center' },
  saveTxt: { color: C.ctaText, fontWeight: '800' },
  link: { color: C.pink, fontWeight: '700' },
  section: { marginTop: 18, marginBottom: 8, color: C.ink, fontWeight: '800' },
  empty: { color: C.sub },
  row: { backgroundColor: '#fff', borderRadius: 16, padding: 12, marginBottom: 8 },
  when: { color: C.sub, fontSize: 12, fontWeight: '700' },
  what: { color: C.ink, fontWeight: '700', marginTop: 2 },
  fine: { color: C.sub, fontSize: 11, textAlign: 'center', marginTop: 8 },
});
