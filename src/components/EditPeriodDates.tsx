import React, { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { C, serif } from '../theme';
import { fmt, parse, todayStr, type DateStr } from '../engine/cycle';
import {
  applyGlobalPeriodDays,
  bleedDaysFromFlows,
  draftChanged,
  effectiveTypicalLength,
  togglePeriodEditDay,
} from '../engine/periodDays';
import { createPeriodEditDraft, monthsForPeriodEditor, scrollMonthForFocus } from '../engine/periodEditDays';
import type { Flow } from '../theme';

const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

interface Props {
  visible: boolean;
  flows: Record<DateStr, Flow>;
  settings: { periodLength: number; cycleLength: number; lutealLength: number };
  focusDay: DateStr | null;
  onClose: () => void;
  onSave: (flows: Record<DateStr, Flow>) => void;
}

export default function EditPeriodDates({ visible, flows, settings, focusDay, onClose, onSave }: Props) {
  const today = todayStr();
  const typical = effectiveTypicalLength(flows, settings);
  const original = useMemo(() => createPeriodEditDraft(flows), [flows]);
  const [draft, setDraft] = useState<Set<DateStr>>(() => new Set(original));
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const monthRefs = useRef<Record<string, number>>({});

  const months = useMemo(() => monthsForPeriodEditor(flows, today), [flows, today]);

  useEffect(() => {
    if (!visible) return;
    const key = scrollMonthForFocus(focusDay, today);
    const y = monthRefs.current[key];
    if (y != null) {
      requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: Math.max(0, y - 8), animated: false }));
    }
  }, [visible, focusDay, today, months]);

  const tryClose = () => {
    if (!draftChanged(original, draft)) {
      onClose();
      return;
    }
    if (Platform.OS === 'web') {
      if (window.confirm('Discard changes to period dates?')) onClose();
      return;
    }
    Alert.alert('Discard changes?', 'Your edits to period days will be lost.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: onClose },
    ]);
  };

  const save = () => {
    const next = applyGlobalPeriodDays(flows, draft);
    onSave(next);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={tryClose}>
      <View style={s.screen}>
        <View style={s.bar}>
          <Pressable onPress={tryClose} hitSlop={12} accessibilityLabel="Cancel">
            <Text style={s.cancel}>Cancel</Text>
          </Pressable>
          <Text style={s.title}>Edit period dates</Text>
          <Pressable onPress={save} hitSlop={12} accessibilityLabel="Save period dates">
            <Text style={s.save}>Save</Text>
          </Pressable>
        </View>
        <Text style={s.hint}>Tap a day to toggle period. First tap pre-fills about {typical} days (Flo-style). Future days cannot be edited.</Text>
        <ScrollView ref={scrollRef} contentContainerStyle={s.scroll} showsVerticalScrollIndicator>
          {months.map((monthKey) => {
            const m = parse(monthKey);
            const year = m.getFullYear();
            const mon = m.getMonth();
            const first = new Date(year, mon, 1, 12);
            const lead = first.getDay();
            const days = new Date(year, mon + 1, 0).getDate();
            const cells: (DateStr | null)[] = Array(lead).fill(null);
            for (let d = 1; d <= days; d++) cells.push(fmt(new Date(year, mon, d, 12)));
            while (cells.length % 7) cells.push(null);
            return (
              <View
                key={monthKey}
                onLayout={(e) => { monthRefs.current[monthKey] = e.nativeEvent.layout.y; }}
                style={s.monthBlock}
              >
                <Text style={s.monthTitle}>{MONTHS[mon]} {year}</Text>
                <View style={s.row}>{DOW.map((d, i) => <Text key={i} style={s.dow}>{d}</Text>)}</View>
                <View style={s.grid}>
                  {cells.map((d, i) => {
                    if (!d) return <View key={i} style={s.cell} />;
                    const future = d > today;
                    const on = draft.has(d);
                    return (
                      <Pressable
                        key={i}
                        style={s.cell}
                        disabled={future}
                        onPress={() => setDraft((prev) => togglePeriodEditDay(prev, d, typical, today))}
                        accessibilityLabel={future ? `${d} not editable` : on ? `Remove period ${d}` : `Add period ${d}`}
                      >
                        <Text style={[s.num, future && s.dim, on && s.numOn]}>{Number(d.slice(8))}</Text>
                        <View style={[s.check, future && s.checkOff, on && s.checkOn]}>
                          {on ? <Text style={s.checkMark}>✓</Text> : null}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </ScrollView>
        <Pressable onPress={save} style={s.pill} accessibilityLabel="Save period dates">
          <Text style={s.pillTxt}>Save</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg, paddingTop: Platform.OS === 'ios' ? 52 : 24 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 8 },
  cancel: { color: C.pink, fontWeight: '700', fontSize: 16 },
  save: { color: C.pink, fontWeight: '800', fontSize: 16 },
  title: { ...serif, fontSize: 18, color: C.ink, fontWeight: '700' },
  hint: { color: C.sub, fontSize: 12, fontWeight: '600', paddingHorizontal: 18, paddingBottom: 8, lineHeight: 16 },
  scroll: { paddingHorizontal: 14, paddingBottom: 100 },
  monthBlock: { marginBottom: 18 },
  monthTitle: { ...serif, fontSize: 20, color: C.ink, marginBottom: 6, paddingHorizontal: 4 },
  row: { flexDirection: 'row' },
  dow: { flex: 1, textAlign: 'center', fontSize: 11, color: C.sub, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 6 },
  num: { fontSize: 14, fontWeight: '700', color: C.ink },
  numOn: { color: '#fff' },
  dim: { opacity: 0.35 },
  check: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#E4D9EE',
    marginTop: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  checkOff: { borderColor: '#E8E8E8' },
  checkOn: { backgroundColor: '#E85D7A', borderColor: '#E85D7A' },
  checkMark: { color: '#fff', fontWeight: '900', fontSize: 14 },
  pill: {
    position: 'absolute',
    bottom: 24,
    left: 24,
    right: 24,
    backgroundColor: C.solid,
    borderRadius: 24,
    paddingVertical: 14,
    alignItems: 'center',
  },
  pillTxt: { color: '#fff', fontWeight: '800', fontSize: 16 },
});