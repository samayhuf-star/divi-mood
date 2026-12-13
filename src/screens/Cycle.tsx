import React, { useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { HeaderActions } from '../components/HeaderActions';
import Calendar from '../components/Calendar';
import DayInfo from '../components/DayInfo';
import PeriodActions from '../components/PeriodActions';
import SymptomLog from '../components/SymptomLog';
import CycleHistory from '../components/CycleHistory';
import Insights from './Insights';
import { C, ESTIMATE, FLOWS, cardShadow, serif } from '../theme';
import { MOODS, addDays, cycleInfoFor, diffDays, todayStr, type MoodLevel } from '../engine/cycle';
import {
  applyPeriodEditDayTap,
  createPeriodEditDraft,
  periodEndFromTypical,
  validatePeriodRange,
  type PeriodEditDraft,
} from '../engine/periodEdit';
import { periodsFromFlows, type PeriodSpan } from '../engine/periods';
import { useStore } from '../store';
import { niceDate } from '../format';
import { rewardedOfferAvailable, showRewardedAd } from '../ads/rewarded';
import { grantRewardUnlock, useRewardUnlock } from '../ads/rewardUnlock';
import { MOOD_STYLE } from '../moodStyle';

export default function Cycle({
  premium, onUnlock, tipsOn, onTips, onInvite,
}: {
  premium: boolean;
  onUnlock: () => void;
  tipsOn: boolean;
  onTips: () => void;
  onInvite: () => void;
}) {
  const rewardUnlocked = useRewardUnlock('cycle_history');
  const [rewardLoading, setRewardLoading] = useState(false);
  const [rewardMsg, setRewardMsg] = useState('');
  const watchForHistory = async () => {
    if (rewardLoading) return;
    setRewardLoading(true);
    setRewardMsg('');
    const res = await showRewardedAd(premium);
    if (res === 'earned') await grantRewardUnlock('cycle_history');
    else if (res === 'dismissed') setRewardMsg('Watch the whole ad to unlock.');
    else setRewardMsg('No ad available right now. Please try again later.');
    setRewardLoading(false);
  };
  const {
    periodStarts, flows, moods, notes, symptoms, settings,
    setFlow, setMood, setNote, setSymptom, setDayEnergy, mode, name, editPeriod,
  } = useStore();
  const today = todayStr();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [selected, setSelected] = useState(today);
  const [month, setMonth] = useState(today);
  const [insights, setInsights] = useState(false);
  const [noteDraft, setNoteDraft] = useState(notes[today] ?? '');
  const [periodEdit, setPeriodEdit] = useState<PeriodEditDraft | null>(null);
  const partner = mode === 'partner';
  const info = cycleInfoFor(today, periodStarts, settings);
  const future = selected > today;
  const logged = moods[selected];

  const periodStart = info?.cycleStart;
  const periodEnd = info ? addDays(info.cycleStart, Math.max(0, settings.periodLength - 1)) : '';
  const lutealStart = info ? addDays(info.ovulationDate, 2) : '';
  const lutealEnd = info ? addDays(info.cycleStart, info.cycleLength - 1) : '';
  const days = (a: string, b: string) => (a && b ? Math.max(1, diffDays(b, a) + 1) : 0);

  const pickDay = (d: string) => {
    setSelected(d);
    setNoteDraft(notes[d] ?? '');
  };

  const beginPeriodEdit = (span: PeriodSpan) => {
    setPeriodEdit(createPeriodEditDraft(span));
    setMonth(span.start);
    setSelected(span.start);
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: 0, animated: true }));
  };

  const cancelPeriodEdit = () => setPeriodEdit(null);

  const savePeriodEdit = () => {
    if (!periodEdit?.draftStart || !periodEdit.draftEnd) {
      Alert.alert('Select dates', 'Tap a start date, then an end date on the calendar.');
      return;
    }
    const err = validatePeriodRange(
      periodEdit.draftStart,
      periodEdit.draftEnd,
      today,
      periodsFromFlows(flows),
      periodEdit.originalStart,
    );
    if (err) {
      Alert.alert('Check the dates', err);
      return;
    }
    editPeriod(periodEdit.originalStart, periodEdit.draftStart, periodEdit.draftEnd);
    setPeriodEdit(null);
  };

  const useTypicalLength = () => {
    if (!periodEdit?.draftStart) {
      Alert.alert('Select a start date', 'Tap the day your period started on the calendar.');
      return;
    }
    const end = periodEndFromTypical(periodEdit.draftStart, settings.periodLength);
    setPeriodEdit({ ...periodEdit, draftEnd: end > today ? today : end, step: 'end' });
    setSelected(periodEdit.draftStart);
  };

  const onCalendarDay = (d: string) => {
    if (periodEdit) {
      const next = applyPeriodEditDayTap(periodEdit, d, today);
      if (next) {
        setPeriodEdit(next);
        setSelected(d);
        setNoteDraft(notes[d] ?? '');
      }
      return;
    }
    pickDay(d);
  };

  return (
    <ScrollView ref={scrollRef} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <View style={s.top}>
        <View style={{ flex: 1 }} />
        <HeaderActions tipsOn={tipsOn} onTips={onTips} onInvite={onInvite} />
      </View>
      <Text style={s.kicker}>🐧</Text>
      <Text style={s.h}>Cycle</Text>
      <Text style={s.sub}>Track mood, flow, symptoms, and fertile days</Text>

      {periodEdit && (
        <View style={s.editBanner}>
          <Text style={s.editBannerSub}>
            Editing period: tap start date, then end date
            {periodEdit.step === 'end' ? ' (now pick end)' : ''}
          </Text>
          <View style={s.editBannerRow}>
            <Pressable onPress={useTypicalLength} style={s.editBtn} accessibilityLabel="Use typical period length">
              <Text style={s.editBtnTxt}>Use typical length</Text>
            </Pressable>
            <Pressable onPress={savePeriodEdit} style={[s.editBtn, s.editBtnPrimary]} accessibilityLabel="Save period edit">
              <Text style={[s.editBtnTxt, { color: '#fff' }]}>Save</Text>
            </Pressable>
            <Pressable onPress={cancelPeriodEdit} style={s.editBtn} accessibilityLabel="Cancel period edit">
              <Text style={s.editBtnTxt}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      )}

      <View style={{ marginTop: 8 }}>
        <Calendar
          month={month}
          onMonth={setMonth}
          selected={selected}
          onSelect={onCalendarDay}
          starts={periodStarts}
          flows={flows}
          moods={moods}
          settings={settings}
          hideLegend
          editRangeStart={periodEdit?.draftStart}
          editRangeEnd={periodEdit?.draftEnd}
        />
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.cardTitle}>{selected === today ? 'Today' : niceDate(selected)} · {name}</Text>
        <DayInfo date={selected} starts={periodStarts} settings={settings} partner={partner} />

        <PeriodActions
          date={selected}
          flows={flows}
          partner={partner}
          periodEditOriginalStart={periodEdit?.originalStart ?? null}
          onBeginEdit={beginPeriodEdit}
        />

        <Text style={s.label}>Mood</Text>
        <View style={s.chips}>
          {MOODS.map((m) => {
            const on = logged === m.level;
            return (
              <Pressable
                key={m.level}
                disabled={future}
                accessibilityLabel={`Log ${m.name}`}
                onPress={() => setMood(selected, on ? null : m.level as MoodLevel)}
                style={[s.chip, { backgroundColor: on ? MOOD_STYLE[m.level].bg : '#fff', borderColor: on ? MOOD_STYLE[m.level].accent : C.line }, future && { opacity: 0.4 }]}
              >
                <Text style={[s.chipTxt, on && { color: MOOD_STYLE[m.level].accent }]} numberOfLines={1}>{m.short}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={s.label}>{partner ? 'Their flow' : 'Flow intensity'}</Text>
        {partner ? (
          <Pressable disabled={future} onPress={() => setFlow(selected, flows[selected] ? null : 'medium')} style={[s.flow, flows[selected] && { backgroundColor: '#F8D0DC' }]} accessibilityLabel="Toggle period day">
            <Text style={s.chipTxt}>{flows[selected] ? 'Period logged · tap to undo' : 'Log a period day'}</Text>
          </Pressable>
        ) : (
          <View style={s.chips}>
            {FLOWS.map((f) => {
              const on = flows[selected] === f.id;
              return (
                <Pressable key={f.id} disabled={future} accessibilityLabel={`Flow ${f.name}`} onPress={() => setFlow(selected, on ? null : f.id)} style={[s.chip, on && { backgroundColor: '#FDE8EE', borderColor: '#F2A8BC' }, future && { opacity: 0.4 }]}>
                  <Text style={s.chipTxt}>{f.name}</Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {!partner && (
          <SymptomLog
            log={symptoms[selected]}
            disabled={future}
            onToggle={(id) => setSymptom(selected, id)}
            onEnergy={(e) => setDayEnergy(selected, e)}
          />
        )}

        <Text style={s.label}>Notes</Text>
        <TextInput
          value={noteDraft}
          onChangeText={setNoteDraft}
          editable={!future}
          placeholder="A few words about the day"
          placeholderTextColor={C.sub}
          multiline
          style={[s.input, future && { opacity: 0.4 }]}
          accessibilityLabel="Day notes"
        />
        <Pressable
          disabled={future}
          style={s.save}
          onPress={() => setNote(selected, noteDraft)}
          accessibilityLabel="Save day note"
        >
          <Text style={s.saveTxt}>Save note</Text>
        </Pressable>
      </View>

      {premium || rewardUnlocked ? (
        <>
          <CycleHistory starts={periodStarts} flows={flows} settings={settings} />
          {!premium && rewardUnlocked && (
            <Text style={s.fine}>Predictions history unlocked for 24 hours after watching an ad.</Text>
          )}
        </>
      ) : (
        <Pressable onPress={onUnlock} style={[s.card, cardShadow]} accessibilityLabel="Unlock predictions history">
          <Text style={s.cardTitle}>Predictions history</Text>
          <Text style={{ color: C.sub, fontSize: 13, lineHeight: 18 }}>
            Averages and past cycles unlock with Divi Plus. Logging periods stays free.
          </Text>
          <Text style={s.link}>Try Divi Plus  ›</Text>
          {rewardedOfferAvailable(premium) && (
            <Pressable
              onPress={watchForHistory}
              disabled={rewardLoading}
              style={{ marginTop: 10 }}
              accessibilityRole="button"
              accessibilityLabel="Watch an ad to unlock predictions history for 24 hours"
            >
              <Text style={s.link}>{rewardLoading ? 'Loading ad…' : '▶ Watch an ad to unlock for 24 hours'}</Text>
              {rewardMsg ? <Text style={{ color: C.sub, fontSize: 12, marginTop: 4 }}>{rewardMsg}</Text> : null}
            </Pressable>
          )}
        </Pressable>
      )}

      <View style={s.overTop}>
        <Text style={s.cardTitle}>Cycle overview</Text>
        <Pressable onPress={() => setInsights((v) => !v)} accessibilityLabel="View insights" hitSlop={8}>
          <Text style={s.link}>{insights ? 'Hide insights' : 'View insights  ›'}</Text>
        </Pressable>
      </View>
      <View style={[s.overview, cardShadow]}>
        <Col title="Period" icon="💧" tint="#FDE8EE" value={periodStart ? `${niceDate(periodStart)} – ${niceDate(periodEnd)}` : '—'} days={periodStart ? `${settings.periodLength} days` : 'Not logged'} />
        <View style={s.div} />
        <Col title="Fertile window" icon="🍃" tint="#E7F6E4" value={info ? `${niceDate(info.fertileStart)} – ${niceDate(info.fertileEnd)}` : '—'} days={info ? `${days(info.fertileStart, info.fertileEnd)} days` : '—'} />
        <View style={s.div} />
        <Col title="Luteal phase" icon="🪷" tint="#E7F0FB" value={info ? `${niceDate(lutealStart)} – ${niceDate(lutealEnd)}` : '—'} days={info ? `${days(lutealStart, lutealEnd)} days` : '—'} />
      </View>
      <Text style={s.fine}>{ESTIMATE}</Text>
      {insights && <Insights premium={premium} onUnlock={onUnlock} />}
    </ScrollView>
  );
}

function Col({ title, icon, tint, value, days }: { title: string; icon: string; tint: string; value: string; days: string }) {
  return (
    <View style={s.col}>
      <View style={[s.icon, { backgroundColor: tint }]}><Text>{icon}</Text></View>
      <Text style={s.colK}>{title}</Text>
      <Text style={s.colV} numberOfLines={3}>{value}</Text>
      <Text style={s.colD}>{days}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 18, paddingBottom: 28 },
  top: { flexDirection: 'row', alignItems: 'center', paddingTop: 4 },
  kicker: { fontSize: 28, textAlign: 'center', marginTop: 4 },
  h: { ...serif, fontSize: 40, color: C.ink, textAlign: 'center', marginTop: 2 },
  sub: { color: C.sub, fontSize: 15, marginTop: 4, textAlign: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 22, padding: 14, marginTop: 12 },
  cardTitle: { fontWeight: '800', color: C.ink, fontSize: 16 },
  label: { marginTop: 10, marginBottom: 6, color: C.sub, fontSize: 12, fontWeight: '800', letterSpacing: 0.4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderRadius: 14, borderWidth: 1, borderColor: C.line, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: '#fff' },
  chipTxt: { color: C.ink, fontWeight: '700', fontSize: 12 },
  flow: { borderRadius: 14, paddingVertical: 10, alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: C.line },
  input: { minHeight: 64, borderRadius: 14, backgroundColor: '#F7F8FC', padding: 10, color: C.ink, fontSize: 14, textAlignVertical: 'top' },
  save: { marginTop: 8, backgroundColor: C.cta, borderRadius: 16, paddingVertical: 10, alignItems: 'center' },
  saveTxt: { color: C.ctaText, fontWeight: '800' },
  overTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, marginBottom: 8 },
  link: { color: C.pink, fontWeight: '700' },
  overview: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 22, paddingVertical: 14, paddingHorizontal: 6 },
  col: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  div: { width: 1, backgroundColor: C.line },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  colK: { color: C.ink, fontWeight: '700', fontSize: 12, marginTop: 8, textAlign: 'center' },
  colV: { color: C.sub, fontSize: 11, textAlign: 'center', marginTop: 4, lineHeight: 15 },
  colD: { color: C.ink, fontWeight: '800', fontSize: 12, marginTop: 4, textAlign: 'center' },
  fine: { color: C.sub, fontSize: 11, textAlign: 'center', marginTop: 8 },
  editBanner: { backgroundColor: '#FFF8FA', borderRadius: 18, borderWidth: 1.5, borderColor: '#E888A8', padding: 12, marginTop: 10 },
  editBannerSub: { color: C.ink, fontWeight: '700', fontSize: 14, lineHeight: 20 },
  editBannerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  editBtn: { borderRadius: 14, borderWidth: 1, borderColor: C.line, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: '#fff' },
  editBtnPrimary: { backgroundColor: C.solid, borderColor: C.solid },
  editBtnTxt: { color: C.ink, fontWeight: '700', fontSize: 12 },
});
