import React, { useMemo } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '../theme';
import { formatPeriodRow } from '../engine/periodDays';
import { periodsFromFlows, type PeriodSpan } from '../engine/periods';
import type { Flow } from '../theme';
import { useStore } from '../store';
import type { DateStr } from '../engine/cycle';

/** Past periods list — edit opens the Flo-style period dates screen. */
export default function PeriodActions({
  flows,
  onEditPeriod,
}: {
  flows: Record<DateStr, Flow>;
  onEditPeriod: (focusDay: DateStr) => void;
}) {
  const { removePeriod } = useStore();
  const spans = useMemo(() => periodsFromFlows(flows), [flows]);

  const confirmDelete = (start: DateStr) => {
    const run = () => removePeriod(start);
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm('Delete this period? Logged flow days will be cleared.')) run();
      return;
    }
    Alert.alert('Delete this period?', 'Logged flow days for this span will be cleared.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: run },
    ]);
  };

  return (
    <View style={s.wrap}>
      <Text style={s.label}>Past periods</Text>
      {spans.length === 0 && (
        <Text style={s.hint}>No periods logged yet. Use Log period or Edit period dates above.</Text>
      )}
      {spans.slice().reverse().map((p) => (
        <PeriodRow key={p.start} span={p} onEdit={() => onEditPeriod(p.start)} onDelete={() => confirmDelete(p.start)} />
      ))}
    </View>
  );
}

function PeriodRow({ span, onEdit, onDelete }: { span: PeriodSpan; onEdit: () => void; onDelete: () => void }) {
  return (
    <View style={s.item}>
      <Text style={s.itemTitle}>{formatPeriodRow(span)}</Text>
      <Pressable accessibilityLabel={`Edit period ${span.start}`} onPress={onEdit} style={s.linkBtn}>
        <Text style={s.link}>Edit</Text>
      </Pressable>
      <Pressable accessibilityLabel={`Delete period ${span.start}`} onPress={onDelete} style={s.linkBtn}>
        <Text style={s.danger}>Delete</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginTop: 12 },
  label: { marginBottom: 6, color: C.sub, fontSize: 12, fontWeight: '800', letterSpacing: 0.4 },
  hint: { color: C.sub, fontSize: 12, lineHeight: 16 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  itemTitle: { flex: 1, color: C.ink, fontWeight: '700', fontSize: 14 },
  linkBtn: { paddingHorizontal: 8, paddingVertical: 4 },
  link: { color: C.pink, fontWeight: '700' },
  danger: { color: C.danger, fontWeight: '700' },
});