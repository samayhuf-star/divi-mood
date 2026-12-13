import React, { useMemo } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '../theme';
import { todayStr, type DateStr } from '../engine/cycle';
import { periodsFromFlows, type PeriodSpan } from '../engine/periods';
import { niceDate } from '../format';
import type { Flow } from '../theme';
import { useStore } from '../store';

/** Manual period start/end + edit/delete for the selected calendar day. */
export default function PeriodActions({
  date,
  flows,
  partner,
  periodEditOriginalStart,
  onBeginEdit,
}: {
  date: DateStr;
  flows: Record<DateStr, Flow>;
  partner: boolean;
  /** When set, a period is being edited on the calendar above. */
  periodEditOriginalStart?: DateStr | null;
  onBeginEdit: (span: PeriodSpan) => void;
}) {
  const { logPeriodStart, logPeriodEnd, removePeriod, settings } = useStore();
  const today = todayStr();
  const future = date > today;
  const spans = useMemo(() => periodsFromFlows(flows), [flows]);
  const onDay = spans.find((p) => date >= p.start && date <= p.end);

  const confirmDelete = (start: DateStr) => {
    const run = () => removePeriod(start);
    if (Platform.OS === 'web') { run(); return; }
    Alert.alert('Delete this period?', 'Logged flow days for this span will be cleared.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: run },
    ]);
  };

  return (
    <View style={s.wrap}>
      <Text style={s.label}>{partner ? 'Their period' : 'Period logging'}</Text>
      <View style={s.row}>
        <Pressable
          disabled={future || !!periodEditOriginalStart}
          accessibilityLabel="Period started"
          onPress={() => logPeriodStart(date)}
          style={[s.btn, onDay?.start === date && s.btnOn, (future || periodEditOriginalStart) && s.dim]}
        >
          <Text style={s.btnTxt}>Period started</Text>
        </Pressable>
        <Pressable
          disabled={future || !!periodEditOriginalStart}
          accessibilityLabel="Period ended"
          onPress={() => logPeriodEnd(date)}
          style={[s.btn, onDay?.end === date && s.btnOn, (future || periodEditOriginalStart) && s.dim]}
        >
          <Text style={s.btnTxt}>Period ended</Text>
        </Pressable>
      </View>
      {onDay && (
        <Text style={s.hint}>
          Logged {niceDate(onDay.start)} – {niceDate(onDay.end)} ({onDay.length} days). Typical length {settings.periodLength} days.
        </Text>
      )}

      <Text style={[s.label, { marginTop: 12 }]}>Past periods</Text>
      {spans.length === 0 && <Text style={s.hint}>No periods logged yet. Tap a day and mark when it started.</Text>}
      {spans.slice().reverse().map((p) => {
        const editingThis = periodEditOriginalStart === p.start;
        return (
          <View key={p.start} style={s.item}>
            <View style={{ flex: 1 }}>
              <Text style={s.itemTitle}>{niceDate(p.start)} – {niceDate(p.end)}</Text>
              <Text style={s.hint}>{p.length} days{editingThis ? ' · editing on calendar' : ''}</Text>
            </View>
            <Pressable
              accessibilityLabel={`Edit period starting ${p.start}`}
              disabled={!!periodEditOriginalStart && !editingThis}
              onPress={() => onBeginEdit(p)}
              style={[s.linkBtn, periodEditOriginalStart && !editingThis && s.dim]}
            >
              <Text style={s.link}>{editingThis ? 'Editing…' : 'Edit'}</Text>
            </Pressable>
            <Pressable
              accessibilityLabel={`Delete period starting ${p.start}`}
              disabled={!!periodEditOriginalStart}
              onPress={() => confirmDelete(p.start)}
              style={[s.linkBtn, periodEditOriginalStart && s.dim]}
            >
              <Text style={s.danger}>Delete</Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginTop: 8 },
  label: { marginBottom: 6, color: C.sub, fontSize: 12, fontWeight: '800', letterSpacing: 0.4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  btn: { borderRadius: 14, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: '#fff' },
  btnOn: { backgroundColor: '#FDE8EE', borderColor: '#F2A8BC' },
  btnTxt: { color: C.ink, fontWeight: '700', fontSize: 13 },
  dim: { opacity: 0.4 },
  hint: { color: C.sub, fontSize: 12, marginTop: 4, lineHeight: 16 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  itemTitle: { color: C.ink, fontWeight: '700', fontSize: 14 },
  linkBtn: { paddingHorizontal: 8, paddingVertical: 4 },
  link: { color: C.pink, fontWeight: '700' },
  danger: { color: C.danger, fontWeight: '700' },
});