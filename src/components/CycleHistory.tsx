import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { C, ESTIMATE, cardShadow } from '../theme';
import { type CycleSettings, type DateStr } from '../engine/cycle';
import { cycleHistory } from '../engine/periods';
import { niceDate } from '../format';
import type { Flow } from '../theme';

export default function CycleHistory({
  starts,
  flows,
  settings,
}: {
  starts: DateStr[];
  flows: Record<DateStr, Flow>;
  settings: CycleSettings;
}) {
  const hist = useMemo(() => cycleHistory(starts, flows, settings), [starts, flows, settings]);

  return (
    <View style={[s.card, cardShadow]}>
      <Text style={s.title} accessibilityRole="header">Cycle history</Text>
      <View style={s.stats}>
        <Stat label="Avg cycle" value={`${hist.avgCycle} days`} />
        <Stat label="Avg period" value={`${hist.avgPeriod} days`} />
        <Stat label="Logged" value={`${hist.cycles.length}`} />
      </View>
      {hist.cycles.length === 0 ? (
        <Text style={s.empty}>Log a few periods to see your history and averages.</Text>
      ) : (
        hist.cycles.map((c) => (
          <View key={c.start} style={s.row} accessibilityLabel={`Cycle starting ${c.start}`}>
            <Text style={s.when}>{niceDate(c.start)} – {niceDate(c.end)}</Text>
            <Text style={s.meta}>
              Period {c.periodLength}d
              {c.cycleLength != null ? ` · Cycle ${c.cycleLength}d` : ' · Cycle in progress'}
            </Text>
          </View>
        ))
      )}
      <Text style={s.fine}>{ESTIMATE}</Text>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.stat}>
      <Text style={s.statV}>{value}</Text>
      <Text style={s.statK}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 22, padding: 16, marginTop: 12 },
  title: { fontWeight: '800', color: C.ink, fontSize: 16, marginBottom: 10 },
  stats: { flexDirection: 'row', marginBottom: 8 },
  stat: { flex: 1, alignItems: 'center' },
  statV: { fontWeight: '800', color: C.ink, fontSize: 16 },
  statK: { color: C.sub, fontSize: 11, marginTop: 2, fontWeight: '700' },
  empty: { color: C.sub, fontSize: 13, lineHeight: 18 },
  row: { paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  when: { color: C.ink, fontWeight: '700', fontSize: 14 },
  meta: { color: C.sub, fontSize: 12, marginTop: 2 },
  fine: { color: C.sub, fontSize: 11, marginTop: 8, textAlign: 'center' },
});
