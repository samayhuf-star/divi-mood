import React, { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { C } from '../theme';
import { addDays, todayStr, type DateStr } from '../engine/cycle';
import { periodsFromFlows, type PeriodSpan } from '../engine/periods';
import { niceDate } from '../format';
import type { Flow } from '../theme';
import { useStore } from '../store';

/** Manual period start/end + edit/delete for the selected calendar day. */
export default function PeriodActions({
  date,
  flows,
  partner,
}: {
  date: DateStr;
  flows: Record<DateStr, Flow>;
  partner: boolean;
}) {
  const { logPeriodStart, logPeriodEnd, editPeriod, removePeriod, settings } = useStore();
  const today = todayStr();
  const future = date > today;
  const spans = useMemo(() => periodsFromFlows(flows), [flows]);
  const onDay = spans.find((p) => date >= p.start && date <= p.end);
  const [editing, setEditing] = useState<PeriodSpan | null>(null);
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');

  const confirmDelete = (start: DateStr) => {
    const run = () => removePeriod(start);
    if (Platform.OS === 'web') { run(); return; }
    Alert.alert('Delete this period?', 'Logged flow days for this span will be cleared.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: run },
    ]);
  };

  const saveEdit = () => {
    if (!editing) return;
    const start = editStart.trim();
    const end = editEnd.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end) || end < start) {
      Alert.alert('Check the dates', 'Use YYYY-MM-DD and make sure the end is on or after the start.');
      return;
    }
    editPeriod(editing.start, start, end);
    setEditing(null);
  };

  return (
    <View style={s.wrap}>
      <Text style={s.label}>{partner ? 'Their period' : 'Period logging'}</Text>
      <View style={s.row}>
        <Pressable
          disabled={future}
          accessibilityLabel="Period started"
          onPress={() => logPeriodStart(date)}
          style={[s.btn, onDay?.start === date && s.btnOn, future && s.dim]}
        >
          <Text style={s.btnTxt}>Period started</Text>
        </Pressable>
        <Pressable
          disabled={future}
          accessibilityLabel="Period ended"
          onPress={() => logPeriodEnd(date)}
          style={[s.btn, onDay?.end === date && s.btnOn, future && s.dim]}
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
      {spans.slice().reverse().map((p) => (
        <View key={p.start} style={s.item}>
          <View style={{ flex: 1 }}>
            <Text style={s.itemTitle}>{niceDate(p.start)} – {niceDate(p.end)}</Text>
            <Text style={s.hint}>{p.length} days</Text>
          </View>
          <Pressable
            accessibilityLabel={`Edit period starting ${p.start}`}
            onPress={() => { setEditing(p); setEditStart(p.start); setEditEnd(p.end); }}
            style={s.linkBtn}
          >
            <Text style={s.link}>Edit</Text>
          </Pressable>
          <Pressable accessibilityLabel={`Delete period starting ${p.start}`} onPress={() => confirmDelete(p.start)} style={s.linkBtn}>
            <Text style={s.danger}>Delete</Text>
          </Pressable>
        </View>
      ))}

      {editing && (
        <View style={s.edit}>
          <Text style={s.itemTitle}>Edit period</Text>
          <Text style={s.hint}>Start (YYYY-MM-DD)</Text>
          <TextInput value={editStart} onChangeText={setEditStart} autoCapitalize="none" style={s.input} accessibilityLabel="Period start date" />
          <Text style={s.hint}>End (YYYY-MM-DD)</Text>
          <TextInput value={editEnd} onChangeText={setEditEnd} autoCapitalize="none" style={s.input} accessibilityLabel="Period end date" />
          <View style={s.row}>
            <Pressable onPress={() => setEditEnd(addDays(editStart || editing.start, Math.max(0, settings.periodLength - 1)))} style={s.btn}>
              <Text style={s.btnTxt}>Use typical length</Text>
            </Pressable>
            <Pressable onPress={saveEdit} style={[s.btn, s.btnOn]} accessibilityLabel="Save period edit">
              <Text style={s.btnTxt}>Save</Text>
            </Pressable>
            <Pressable onPress={() => setEditing(null)} style={s.btn}>
              <Text style={s.btnTxt}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      )}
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
  edit: { marginTop: 10, backgroundColor: '#F7F8FC', borderRadius: 16, padding: 12 },
  input: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, paddingVertical: 8, marginTop: 4, marginBottom: 8, color: C.ink },
});
