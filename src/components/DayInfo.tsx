import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '../theme';
import { lateStatus } from '../engine/late';
import { effectiveTypicalLength, isBleedDay } from '../engine/periodDays';
import { periodsFromFlows } from '../engine/periods';
import { PHASE_TIPS, PARTNER_TIPS, cycleInfoFor, diffDays, parse, todayStr, type CycleSettings, type DateStr, type Phase } from '../engine/cycle';
import type { Flow } from '../theme';

const PHASE_NAME: Record<Phase, string> = { period: 'Period', follicular: 'Follicular', fertile: 'Fertile window', ovulation: 'Ovulation day', luteal: 'Luteal', pms: 'PMS days' };
const PHASE_COLOR: Record<Phase, string> = { period: C.period, follicular: C.sky, fertile: C.mint, ovulation: C.mintDark, luteal: C.sky, pms: '#D9C9FF' };
const SHORT = (d: DateStr) => parse(d).toDateString().slice(4, 10);
const IN = (n: number) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : n > 0 ? `in ${n} days` : `${-n} days ago`);

function periodDayLabel(date: DateStr, flows: Record<DateStr, Flow>): string | null {
  const spans = periodsFromFlows(flows);
  const span = spans.find((p) => date >= p.start && date <= p.end);
  if (!span) return null;
  const day = diffDays(date, span.start) + 1;
  return `Period day ${day} of ${span.length}`;
}

/** Facts about the selected day: cycle day, phase and predictions. */
export default function DayInfo({
  date,
  starts,
  flows,
  settings,
  partner,
  onEditPeriodDates,
  onLogPeriod,
  onPeriodEndsToday,
}: {
  date: DateStr;
  starts: DateStr[];
  flows: Record<DateStr, Flow>;
  settings: CycleSettings;
  partner: boolean;
  onEditPeriodDates?: () => void;
  onLogPeriod?: () => void;
  onPeriodEndsToday?: () => void;
}) {
  const info = cycleInfoFor(date, starts, settings);
  const today = todayStr();
  const onBleed = isBleedDay(flows, date);
  const typical = effectiveTypicalLength(flows, settings);

  if (!info) {
    return (
      <View style={s.box}>
        <Text style={s.line}>Log a period to see predictions.</Text>
        {onLogPeriod && date <= today && (
          <Pressable onPress={onLogPeriod} style={s.btn} accessibilityLabel="Log period">
            <Text style={s.btnTxt}>Log period</Text>
          </Pressable>
        )}
        {onEditPeriodDates && (
          <Pressable onPress={onEditPeriodDates} style={s.linkBtn} accessibilityLabel="Edit period dates">
            <Text style={s.link}>Edit period dates</Text>
          </Pressable>
        )}
      </View>
    );
  }

  const ls = date === today ? lateStatus(today, starts, settings) : null;
  const lateBy = ls && ls.daysLate > 0 ? ls.daysLate : 0;
  const ovIn = diffDays(info.ovulationDate, date);
  const next = diffDays(info.nextPeriod, date);
  const periodLine = onBleed ? periodDayLabel(date, flows) : null;
  const phaseLabel = periodLine
    ?? (info.phase === 'fertile' ? 'Fertile window' : info.phase === 'ovulation' ? 'Ovulation day' : PHASE_NAME[info.phase]);
  const tip = lateBy
    ? (partner ? 'Be gentle, no pressure. Stress and travel can shift a cycle.' : 'Stress, travel and sleep can shift a cycle. Log your period when it starts.')
    : (partner ? PARTNER_TIPS : PHASE_TIPS)[info.phase];

  const showEndsToday = date === today && onBleed && onPeriodEndsToday;
  const showLog = date <= today && !onBleed && onLogPeriod;

  return (
    <View style={s.box}>
      <View style={s.head}>
        <View style={[s.chip, { backgroundColor: lateBy ? '#FFE3E0' : PHASE_COLOR[info.phase] }]}>
          <Text style={[s.chipTxt, !lateBy && onBleed && { color: '#fff' }]}>{lateBy ? 'Period late' : phaseLabel}</Text>
        </View>
        <Text style={s.day}>
          {lateBy ? `Today · ${lateBy} day${lateBy === 1 ? '' : 's'} late` : `Cycle day ${info.cycleDay}`}
        </Text>
      </View>
      <View style={s.cols}>
        <View style={s.col}>
          <Text style={s.k}>{lateBy ? 'Was expected' : 'Next period'}</Text>
          <Text style={s.v}>{lateBy && ls ? `${SHORT(ls.expected)} · ${IN(-lateBy)}` : `${SHORT(info.nextPeriod)} · ${IN(next)}`}</Text>
        </View>
        <View style={s.col}>
          <Text style={s.k}>Ovulation</Text>
          <Text style={s.v}>{`${SHORT(info.ovulationDate)} · ${IN(ovIn)}`}</Text>
        </View>
      </View>
      {showLog && (
        <Pressable onPress={onLogPeriod} style={s.btn} accessibilityLabel="Log period">
          <Text style={s.btnTxt}>Log period</Text>
        </Pressable>
      )}
      {showEndsToday && (
        <Pressable onPress={onPeriodEndsToday} style={[s.btn, s.btnSecondary]} accessibilityLabel="Period ends today">
          <Text style={s.btnTxtSec}>Period ends today?</Text>
        </Pressable>
      )}
      {onEditPeriodDates && (
        <Pressable onPress={onEditPeriodDates} style={s.linkBtn} accessibilityLabel="Edit period dates">
          <Text style={s.link}>Edit period dates</Text>
        </Pressable>
      )}
      <Text style={s.fine}>Typical period length · {typical} days</Text>
      <Text style={s.tip}>{tip}</Text>
      <Text style={s.tip}>General estimate, not medical advice.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  box: { backgroundColor: C.card, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8, marginTop: 8 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 },
  chip: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 },
  chipTxt: { fontSize: 12, fontWeight: '900', color: C.ink },
  day: { fontSize: 13, fontWeight: '800', color: C.ink },
  cols: { flexDirection: 'row', marginTop: 6, gap: 8 },
  col: { flex: 1 },
  k: { fontSize: 10, fontWeight: '800', color: C.sub, textTransform: 'uppercase' },
  v: { fontSize: 13, fontWeight: '800', color: C.ink },
  line: { fontSize: 12, fontWeight: '700', color: C.ink, marginTop: 5 },
  btn: { marginTop: 10, backgroundColor: C.solid, borderRadius: 16, paddingVertical: 10, alignItems: 'center' },
  btnSecondary: { backgroundColor: '#FDE8EE' },
  btnTxt: { color: '#fff', fontWeight: '800', fontSize: 14 },
  btnTxtSec: { color: C.ink, fontWeight: '800', fontSize: 14 },
  linkBtn: { marginTop: 8, alignSelf: 'flex-start' },
  link: { color: C.pink, fontWeight: '800', fontSize: 14 },
  fine: { fontSize: 11, color: C.sub, fontWeight: '600', marginTop: 6 },
  tip: { fontSize: 11, color: C.sub, fontWeight: '600', marginTop: 2 },
});