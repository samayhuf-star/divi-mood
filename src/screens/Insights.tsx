import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import RiskMeter from '../components/RiskMeter';
import { C, ESTIMATE, cardShadow } from '../theme';
import { MOODS, PARTNER_TIPS, addDays, cycleInfoFor, expectedMood, moodName, pregnancyRisk, todayStr } from '../engine/cycle';
import { useStore } from '../store';
import { niceDate } from '../format';

export default function Insights({ premium, onUnlock }: { premium: boolean; onUnlock: () => void }) {
  const { periodStarts, moods, settings, mode } = useStore();
  const partner = mode === 'partner';
  const week = Array.from({ length: 7 }, (_, i) => addDays(todayStr(), i));
  const today = todayStr();
  const info = cycleInfoFor(today, periodStarts, settings);
  const shift = info && info.fertileEnd < today ? info.cycleLength : 0;
  const ovNext = info ? addDays(info.ovulationDate, shift) : '';
  const fsNext = info ? addDays(info.fertileStart, shift) : '';
  const feNext = info ? addDays(info.fertileEnd, shift) : '';
  const risk = pregnancyRisk(today, periodStarts, settings);
  const logged = Object.keys(moods).sort();
  let streak = 0;
  for (let d = moods[today] ? today : addDays(today, -1); moods[d]; d = addDays(d, -1)) streak++;
  const avg = logged.length ? logged.reduce((a, d) => a + moods[d], 0) / logged.length : 0;
  const counts: Record<number, number> = {};
  logged.forEach((d) => { counts[moods[d]] = (counts[moods[d]] || 0) + 1; });
  const topLvl = Object.keys(counts).sort((a, b) => counts[Number(b)] - counts[Number(a)])[0];
  const topMood = topLvl ? MOODS.find((x) => x.level === Number(topLvl)) : null;
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));

  return (
    <View style={{ marginTop: 8 }}>
      {partner ? (
        <View style={[s.card, cardShadow]}>
          <Text style={s.cardTitle}>7-day mood notes</Text>
          {premium ? (
            week.map((d) => {
              const i = cycleInfoFor(d, periodStarts, settings);
              if (!i) return null;
              const lvl = expectedMood(i.phase);
              return (
                <View key={d} style={{ paddingVertical: 6 }}>
                  <Text style={{ color: C.ink, fontWeight: '800' }}>{d === today ? 'Today' : niceDate(d)} · {moodName(lvl)}</Text>
                  <Text style={{ color: C.sub, fontSize: 12 }}>{PARTNER_TIPS[i.phase]}</Text>
                </View>
              );
            })
          ) : (
            <Lock onPress={onUnlock} title="Unlock the 7-day notes" />
          )}
          <Text style={s.warn}>A light guess from what you entered. {ESTIMATE}</Text>
        </View>
      ) : (
        <View style={[s.card, cardShadow]}>
          <Text style={s.cardTitle}>Estimate meter</Text>
          {premium && risk ? (
            <>
              <RiskMeter risk={risk} />
              <Text style={s.reason}>{risk.reason}</Text>
            </>
          ) : (
            <Lock onPress={onUnlock} title="Unlock with Divi Mood Pro" />
          )}
          <Text style={s.warn}>A calendar-based estimate. {ESTIMATE} Not a method of birth control. “Very low” never means zero.</Text>
        </View>
      )}

      {info && (
        <View style={[s.card, cardShadow]}>
          <Text style={s.cardTitle}>This cycle</Text>
          <Row k="Cycle day" v={`${info.cycleDay} of ${info.cycleLength}`} />
          <Row k="Next period" v={`${niceDate(info.nextPeriod)} · ${info.daysToNextPeriod} days`} />
          <Row k="Ovulation estimate" v={niceDate(ovNext)} />
          <Row k="Fertile window estimate" v={`${niceDate(fsNext)} – ${niceDate(feNext)}`} />
          {info.uncertain && <Text style={s.note}>Dates are less certain until a few more cycles are logged.</Text>}
          <Text style={s.note}>{ESTIMATE}</Text>
        </View>
      )}

      <View style={[s.card, cardShadow]}>
        <Text style={s.cardTitle}>Mood notes</Text>
        {logged.length === 0 ? (
          <Text style={s.note}>Log a mood and your streak will show up here.</Text>
        ) : (
          <>
            <Row k="Logging streak" v={`${streak} day${streak === 1 ? '' : 's'}`} />
            <Row k="Days logged" v={String(logged.length)} />
            <Row k="Average mood" v={`${avg.toFixed(1)} / 6`} />
            {topMood && <Row k="Most common" v={topMood.name} />}
          </>
        )}
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.cardTitle}>Last 14 days</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 110, gap: 4, marginTop: 8 }}>
          {days.map((d) => {
            const lvl = moods[d];
            const m = lvl ? MOODS.find((x) => x.level === lvl)! : null;
            return (
              <View key={d} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
                <View style={{ width: '100%', height: lvl ? lvl * 16 : 6, borderRadius: 8, backgroundColor: m ? m.color : C.line }} />
                <Text style={{ fontSize: 9, color: C.sub, marginTop: 3 }}>{Number(d.slice(8))}</Text>
              </View>
            );
          })}
        </View>
        <Text style={s.note}>Taller bar means a higher mood. Pale means not logged.</Text>
      </View>
    </View>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, gap: 8 }}>
    <Text style={{ color: C.sub, flex: 1 }}>{k}</Text>
    <Text style={{ color: C.ink, fontWeight: '700', flexShrink: 1, textAlign: 'right' }}>{v}</Text>
  </View>
);

function Lock({ onPress, title }: { onPress: () => void; title: string }) {
  return (
    <Pressable onPress={onPress} style={s.lock} accessibilityLabel={title}>
      <Text style={{ fontSize: 28 }}>🔒</Text>
      <Text style={{ color: C.ink, fontWeight: '800', marginTop: 4 }}>{title}</Text>
      <Text style={{ color: C.sub, marginTop: 2 }}>Part of Divi Mood Pro</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 22, padding: 16, marginBottom: 12 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: C.ink, marginBottom: 6 },
  reason: { textAlign: 'center', color: C.sub, marginTop: 6 },
  warn: { fontSize: 12, color: '#8A6A3B', backgroundColor: '#F8F1E4', borderRadius: 12, padding: 10, marginTop: 12, lineHeight: 17 },
  note: { fontSize: 12, color: C.sub, marginTop: 8 },
  lock: { alignItems: 'center', paddingVertical: 18, backgroundColor: '#F4F7FB', borderRadius: 16 },
});
