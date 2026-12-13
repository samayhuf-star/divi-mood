import React, { useMemo, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { C, serif } from '../theme';
import { fmt, parse, todayStr, type CycleSettings, type DateStr } from '../engine/cycle';
import type { Flow } from '../theme';
import { CALENDAR_LEGEND, calendarDayVisual } from './calendarDisplay';

const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

interface Props {
  month: DateStr;
  onMonth: (d: DateStr) => void;
  selected: DateStr;
  onSelect: (d: DateStr) => void;
  onLongPressDay?: (d: DateStr) => void;
  starts: DateStr[];
  flows: Record<DateStr, Flow>;
  moods?: Record<string, number>;
  settings: CycleSettings;
  hideLegend?: boolean;
  onCollapse?: () => void;
}

export default function Calendar({
  month, onMonth, selected, onSelect, onLongPressDay, starts, flows, moods, settings, hideLegend, onCollapse,
}: Props) {
  const m = parse(month);
  const year = m.getFullYear();
  const mon = m.getMonth();
  const today = todayStr();

  const cells = useMemo(() => {
    const first = new Date(year, mon, 1, 12);
    const lead = first.getDay();
    const days = new Date(year, mon + 1, 0).getDate();
    const out: (DateStr | null)[] = Array(lead).fill(null);
    for (let d = 1; d <= days; d++) out.push(fmt(new Date(year, mon, d, 12)));
    while (out.length % 7) out.push(null);
    return out;
  }, [year, mon]);

  const shift = (n: number) => onMonth(fmt(new Date(year, mon + n, 1, 12)));
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 14 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5,
    onPanResponderRelease: (_, g) => { if (g.dy < -40) shift(1); else if (g.dy > 40) shift(-1); },
  }), [year, mon, onMonth]); // eslint-disable-line react-hooks/exhaustive-deps

  const [focus, setFocus] = useState<string | null>(null);

  return (
    <View style={s.wrap} {...pan.panHandlers}>
      <View style={s.head}>
        <Pressable onPress={() => shift(-1)} hitSlop={12} accessibilityLabel="Previous month"><Text style={s.arrow}>‹</Text></Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={s.title}>{MONTHS[mon]} {year}</Text>
        </View>
        <Pressable onPress={() => shift(1)} hitSlop={12} accessibilityLabel="Next month"><Text style={s.arrow}>›</Text></Pressable>
      </View>
      <View style={s.row}>
        {DOW.map((d, i) => <Text key={i} style={s.dow}>{d}</Text>)}
      </View>
      <View style={s.grid}>
        {cells.map((d, i) => {
          if (!d) return <View key={i} style={s.cell} />;
          const vis = calendarDayVisual(d, starts, flows, settings, today, moods);
          const isSel = d === selected;
          const hasCircle = vis.loggedPeriod || vis.predictedPeriod || vis.fertile || vis.ovulation || vis.today || isSel;
          const dim = focus && !matchesFocus(vis, focus);
          return (
            <Pressable
              key={i}
              style={s.cell}
              onPress={() => onSelect(d)}
              onLongPress={onLongPressDay ? () => onLongPressDay(d) : undefined}
              accessibilityLabel={`Select ${d}`}
            >
              {vis.today && <Text style={s.todayLbl}>Today</Text>}
              <View style={[s.daySlot, dim && { opacity: 0.28 }]}>
                {hasCircle ? (
                  <View
                    style={[
                      s.day,
                      vis.loggedPeriod && s.logged,
                      vis.predictedPeriod && s.predicted,
                      vis.fertile && !vis.ovulation && s.fertile,
                      vis.ovulation && s.ovulation,
                      vis.today && !isSel && s.todayRing,
                      isSel && s.selected,
                    ]}
                  >
                    <Text style={[s.num, vis.loggedPeriod && s.numWhite]}>{Number(d.slice(8))}</Text>
                    {vis.ovulation && <View style={s.ovDot} />}
                  </View>
                ) : (
                  <Text style={[s.plainNum, isSel && s.plainSel]}>{Number(d.slice(8))}</Text>
                )}
                {vis.hasMood && <View style={s.moodDot} />}
              </View>
            </Pressable>
          );
        })}
      </View>
      {!hideLegend && (
        <View style={s.legend}>
          {CALENDAR_LEGEND.map((item) => (
            <Pressable
              key={item.key}
              onPress={() => setFocus((f) => (f === item.key ? null : item.key))}
              style={[s.chip, focus === item.key && s.chipOn]}
              accessibilityLabel={`Highlight ${item.label}`}
            >
              <LegendSwatch kind={item.key} />
              <Text style={s.legendTxt}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {onCollapse && (
        <Pressable onPress={onCollapse} hitSlop={8} accessibilityLabel="Minimise calendar" style={s.collapse}>
          <Text style={s.collapseTxt}>⌃ Minimise</Text>
        </Pressable>
      )}
    </View>
  );
}

function matchesFocus(vis: ReturnType<typeof calendarDayVisual>, key: string): boolean {
  if (key === 'logged') return vis.loggedPeriod;
  if (key === 'predicted') return vis.predictedPeriod;
  if (key === 'fertile') return vis.fertile;
  if (key === 'ovulation') return vis.ovulation;
  if (key === 'today') return vis.today;
  return true;
}

function LegendSwatch({ kind }: { kind: string }) {
  const base = { width: 14, height: 14, borderRadius: 7 };
  if (kind === 'logged') return <View style={[base, { backgroundColor: '#E85D7A' }]} />;
  if (kind === 'predicted') return <View style={[base, { borderWidth: 2, borderColor: '#F2A8BC', borderStyle: 'dashed' as const }]} />;
  if (kind === 'fertile') return <View style={[base, { backgroundColor: '#C5E8E0' }]} />;
  if (kind === 'ovulation') return <View style={[base, { backgroundColor: '#6BBFAC', borderWidth: 1, borderColor: '#3D9A87' }]} />;
  return <View style={[base, { borderWidth: 2, borderColor: C.ink }]} />;
}

const s = StyleSheet.create({
  wrap: { ...({ userSelect: 'none' } as object), backgroundColor: C.card, borderRadius: 28, padding: 14, shadowColor: '#8AA0C4', shadowOpacity: 0.14, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 3 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 8, marginBottom: 6 },
  title: { ...serif, fontSize: 22, color: C.ink },
  arrow: { fontSize: 28, color: C.pink, fontWeight: '700', paddingHorizontal: 8 },
  row: { flexDirection: 'row' },
  dow: { flex: 1, textAlign: 'center', fontSize: 11, color: C.sub, fontWeight: '700', paddingVertical: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 2, minHeight: 48 },
  daySlot: { alignItems: 'center', justifyContent: 'center' },
  day: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  logged: { backgroundColor: '#E85D7A' },
  predicted: { borderWidth: 2, borderColor: '#F2A8BC', borderStyle: 'dashed' },
  fertile: { backgroundColor: '#C5E8E0' },
  ovulation: { backgroundColor: '#6BBFAC' },
  todayRing: { borderWidth: 2, borderColor: C.ink },
  selected: { borderWidth: 2, borderColor: C.lilac },
  num: { fontSize: 13, color: C.ink, fontWeight: '600' },
  numWhite: { color: '#fff', fontWeight: '800' },
  plainNum: { fontSize: 13, color: C.ink, fontWeight: '600', paddingVertical: 8 },
  plainSel: { fontWeight: '900', textDecorationLine: 'underline' },
  moodDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: C.ink, opacity: 0.45, marginTop: 2 },
  ovDot: { position: 'absolute', bottom: 2, width: 4, height: 4, borderRadius: 2, backgroundColor: '#fff' },
  todayLbl: { fontSize: 8, fontWeight: '800', color: C.ink, marginBottom: -2 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 6, rowGap: 4, marginTop: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 10 },
  chipOn: { backgroundColor: C.pinkSoft },
  legendTxt: { fontSize: 10, color: C.sub, fontWeight: '600' },
  collapse: { alignSelf: 'center', marginTop: 4, paddingHorizontal: 12, paddingVertical: 3 },
  collapseTxt: { fontSize: 12, fontWeight: '800', color: C.pink },
});