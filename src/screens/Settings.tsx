import React, { useEffect, useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { C, ESTIMATE, cardShadow, serif } from '../theme';
import { useStore, startsFromFlows } from '../store';
import { useSoundSetting } from '../sound';
import { useAlertSetting, useTipSetting } from '../notifications';
import { openManageSubscriptions } from '../purchases';
import { shareApp } from '../share';
import { adPrivacyOptionsRequired, showAdPrivacyOptions } from '../ads/init';
import DoctorSummary from '../components/DoctorSummary';
import NotificationsSettings from './NotificationsSettings';
import { exportDayLogsCsv } from '../exportData';
import {
  canUseBiometrics,
  disableLock,
  enablePin,
  getLockSettings,
  setBiometrics,
  subscribeLock,
  type LockSettings,
} from '../appLock';
import { todayStr } from '../engine/cycle';
import { ACCENT_THEMES, getAccentTheme, setAccentTheme, subscribeAccentTheme, type AccentTheme } from '../themePrefs';

function Step({ label, v, min, max, onChange }: { label: string; v: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <View style={s.row}>
      <Text style={s.lbl}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable style={s.step} onPress={() => onChange(Math.max(min, v - 1))} accessibilityLabel={`Decrease ${label}`}><Text style={s.stepTxt}>−</Text></Pressable>
        <Text style={s.val}>{v}</Text>
        <Pressable style={s.step} onPress={() => onChange(Math.min(max, v + 1))} accessibilityLabel={`Increase ${label}`}><Text style={s.stepTxt}>+</Text></Pressable>
      </View>
    </View>
  );
}

export default function Settings({
  premium, onUnlock, onRestore, onRestart,
}: {
  premium: boolean;
  onUnlock: () => void;
  onRestore: () => void;
  onRestart: () => void;
}) {
  const {
    settings, setSettings, wipe, profiles, activeId, removeProfile, name, flows, moods, notes, symptoms,
    periodStarts, setLastPeriodDate,
  } = useStore();
  const [confirm, setConfirm] = useState(false);
  const [docOpen, setDocOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [soundOn, setSoundOn] = useSoundSetting();
  const [alertsOn, setAlertsOn] = useAlertSetting();
  const [tipsOn, setTipsOn] = useTipSetting();
  const [lock, setLock] = useState<LockSettings>(getLockSettings());
  const [pinDraft, setPinDraft] = useState('');
  const lastLogged = periodStarts[periodStarts.length - 1] ?? todayStr();
  const [lastDraft, setLastDraft] = useState(lastLogged);
  const [bioAvailable, setBioAvailable] = useState(false);
  const [accent, setAccent] = useState<AccentTheme>(getAccentTheme());

  const [adPrivacy, setAdPrivacy] = useState(false);

  useEffect(() => subscribeLock(setLock), []);
  useEffect(() => { adPrivacyOptionsRequired().then(setAdPrivacy).catch(() => {}); }, []);
  useEffect(() => subscribeAccentTheme(setAccent), []);
  useEffect(() => {
    canUseBiometrics().then(setBioAvailable).catch(() => setBioAvailable(false));
  }, []);

  if (notifOpen) {
    return <NotificationsSettings premium={premium} onUnlock={onUnlock} onBack={() => setNotifOpen(false)} />;
  }

  const reset = () => {
    const run = () => { wipe(); setConfirm(false); };
    if (Platform.OS === 'web') { setConfirm(true); return; }
    Alert.alert(
      'Reset Divi Mood?',
      'This clears moods, cycle logs, journal notes, partner profiles, and onboarding on this phone, and cancels reminders. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: run },
      ],
    );
  };

  const saveLastPeriod = () => {
    const d = lastDraft.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) {
      Alert.alert('Check the date', 'Use YYYY-MM-DD for the last period start.');
      return;
    }
    setLastPeriodDate(d);
    Alert.alert('Updated', 'Last period date saved. Predictions refresh from your logged periods.');
  };

  const setupPin = async () => {
    const ok = await enablePin(pinDraft);
    if (!ok) {
      Alert.alert('PIN needed', 'Choose a 4–8 digit PIN.');
      return;
    }
    setPinDraft('');
    Alert.alert('App lock on', 'Divi will ask for your PIN when you open the app.');
  };

  const exportCsv = async () => {
    if (!premium) {
      onUnlock();
      return;
    }
    const ok = await exportDayLogsCsv({ flows, moods, notes, symptoms });
    if (!ok) Alert.alert('Export', 'Could not share the CSV right now.');
  };

  return (
    <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <Text style={s.h}>Settings</Text>

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>Share Divi</Text>
        <Pressable style={s.soft} onPress={() => shareApp()} accessibilityLabel="Share app">
          <Text style={s.softTxt}>Share App</Text>
        </Pressable>
        <Text style={s.small}>Opens the share sheet with a note and the App Store link.</Text>
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>People ({profiles.length})</Text>
        {profiles.map((p) => (
          <View key={p.id} style={s.row}>
            <Text style={s.lbl}>{p.name}{p.id === activeId ? '  · showing' : ''}</Text>
            {profiles.length > 1 && <Pressable onPress={() => removeProfile(p.id)} accessibilityLabel={`Remove ${p.name}`}><Text style={s.danger}>Remove</Text></Pressable>}
          </View>
        ))}
        <Text style={s.small}>Each person has their own penguin. One person is free; Divi Mood Pro covers up to five.</Text>
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>{name}&apos;s cycle</Text>
        <Step label="Typical cycle length" v={settings.cycleLength} min={21} max={45} onChange={(n) => setSettings({ cycleLength: n })} />
        <Step label="Typical period length" v={settings.periodLength} min={2} max={10} onChange={(n) => setSettings({ periodLength: n })} />
        <Text style={s.small}>Once you log real periods, Divi uses your own average. {ESTIMATE}</Text>
        <Text style={[s.lbl, { marginTop: 10 }]}>Last period start</Text>
        <TextInput
          value={lastDraft}
          onChangeText={setLastDraft}
          autoCapitalize="none"
          placeholder="YYYY-MM-DD"
          placeholderTextColor={C.sub}
          style={s.input}
          accessibilityLabel="Last period start date"
        />
        {lastDraft !== lastLogged && (
          <Pressable onPress={() => setLastDraft(lastLogged)} accessibilityLabel="Reset to logged last period" style={{ paddingVertical: 6 }}>
            <Text style={s.link}>Use logged date ({lastLogged})</Text>
          </Pressable>
        )}
        <Pressable onPress={saveLastPeriod} accessibilityLabel="Save last period date" style={s.outline}>
          <Text style={s.outlineTxt}>Save last period date</Text>
        </Pressable>
        <Text style={s.small}>Edits the most recent period without wiping moods or notes.</Text>
        <Pressable onPress={onRestart} accessibilityLabel="Start over with a new date" style={s.outline}>
          <Text style={s.outlineTxt}>Start over with a new date</Text>
        </Pressable>
        <Text style={s.small}>Pick a different last period for {name}. This clears {name}&apos;s logged dates, moods, and notes.</Text>
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>Cycle summary</Text>
        <Pressable onPress={() => setDocOpen(true)} accessibilityLabel="Open cycle summary" style={s.outline}>
          <Text style={s.outlineTxt}>View cycle summary</Text>
        </Pressable>
        <Text style={s.small}>A note of what you logged, to read or send. {ESTIMATE}</Text>
      </View>
      <DoctorSummary visible={docOpen} name={name} starts={startsFromFlows(flows)} flows={flows} settings={settings} onClose={() => setDocOpen(false)} />

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>Notifications</Text>
        <Pressable onPress={() => setNotifOpen(true)} accessibilityLabel="Open notification settings" style={s.outline}>
          <Text style={s.outlineTxt}>Notification settings</Text>
        </Pressable>
        <Toggle label="Wellness tips, every 2–3 days" on={tipsOn} onPress={() => setTipsOn(!tipsOn)} />
        <Toggle label="Daily mood note at 2 pm" on={alertsOn} onPress={() => setAlertsOn(!alertsOn)} />
        <Toggle label="Penguin sounds" on={soundOn} onPress={() => setSoundOn(!soundOn)} />
        <Text style={s.small}>Tips, mood notes, period and fertile reminders are scheduled on this phone. {ESTIMATE}</Text>
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>App lock</Text>
        {!lock.enabled ? (
          <>
            <Text style={s.small}>Optional PIN so Divi stays private on a shared phone.</Text>
            <TextInput
              value={pinDraft}
              onChangeText={(t) => setPinDraft(t.replace(/\D/g, '').slice(0, 8))}
              keyboardType="number-pad"
              secureTextEntry
              placeholder="4–8 digit PIN"
              placeholderTextColor={C.sub}
              style={s.input}
              accessibilityLabel="New app lock PIN"
            />
            <Pressable onPress={setupPin} style={s.outline} accessibilityLabel="Turn on app lock">
              <Text style={s.outlineTxt}>Turn on PIN lock</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Toggle
              label="Face ID / Touch ID"
              on={lock.biometrics}
              onPress={async () => {
                if (!bioAvailable && !lock.biometrics) {
                  Alert.alert('Biometrics unavailable', 'This device has no Face ID or fingerprint enrolled.');
                  return;
                }
                await setBiometrics(!lock.biometrics);
              }}
            />
            <Pressable
              onPress={async () => {
                await disableLock();
                setPinDraft('');
              }}
              style={s.outline}
              accessibilityLabel="Turn off app lock"
            >
              <Text style={s.outlineTxt}>Turn off app lock</Text>
            </Pressable>
          </>
        )}
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>Theme {premium ? '' : '(Divi Mood Pro)'}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
          {ACCENT_THEMES.map((t) => {
            const on = accent === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => {
                  if (!premium) { onUnlock(); return; }
                  setAccentTheme(t.id);
                }}
                accessibilityLabel={`Theme ${t.label}`}
                style={{
                  width: 64, alignItems: 'center', paddingVertical: 8, borderRadius: 14,
                  backgroundColor: on ? '#F4F7FF' : '#fff', borderWidth: 1.5, borderColor: on ? t.swatch : C.line,
                }}
              >
                <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: t.swatch }} />
                <Text style={{ color: C.ink, fontSize: 11, fontWeight: '700', marginTop: 4 }}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={s.small}>Accent colors for Divi. Sky stays free as the default.</Text>
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>Data</Text>
        <Pressable onPress={exportCsv} accessibilityLabel="Export CSV" style={s.outline}>
          <Text style={s.outlineTxt}>{premium ? 'Export CSV' : 'Export CSV (Divi Mood Pro)'}</Text>
        </Pressable>
        <Text style={s.small}>Share a CSV of moods, flow, symptoms, and notes. Stays local until you share it.</Text>
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>Divi Mood Pro {premium ? '✓' : ''}</Text>
        {!premium && (
          <Pressable style={s.solid} onPress={onUnlock} accessibilityLabel="See Divi Mood Pro plans">
            <Text style={s.solidTxt}>See plans</Text>
          </Pressable>
        )}
        <Pressable onPress={onRestore} style={{ paddingVertical: 10 }} accessibilityLabel="Restore purchases"><Text style={s.link}>Restore purchases</Text></Pressable>
        {Platform.OS !== 'web' && <Pressable onPress={openManageSubscriptions} style={{ paddingVertical: 8 }} accessibilityLabel="Manage subscription"><Text style={s.link}>Manage subscription</Text></Pressable>}
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>Your privacy</Text>
        <Text style={s.small}>Your mood, cycle and journal logs stay on this phone. No account is needed. The free version shows ads from Google AdMob; Divi Mood Pro removes them. Your logs are not used for ads and are not sold. App usage events go to Firebase, and reminder on/off choices go to OneSignal.</Text>
        <Pressable onPress={() => Linking.openURL('https://klenzer.online/divi-mood/privacy')} style={s.linkHit}><Text style={s.link}>Privacy policy</Text></Pressable>
        <Pressable onPress={() => Linking.openURL('https://klenzer.online/divi-mood/terms')} style={s.linkHit}><Text style={s.link}>Terms of use</Text></Pressable>
        <Pressable onPress={() => Linking.openURL('mailto:samayhuf@gmail.com')} style={s.linkHit}><Text style={s.link}>Contact support</Text></Pressable>
        {adPrivacy && <Pressable onPress={() => { void showAdPrivacyOptions(); }} style={s.linkHit} accessibilityLabel="Ad privacy choices"><Text style={s.link}>Ad privacy choices</Text></Pressable>}
        {confirm ? (
          <View style={{ flexDirection: 'row', gap: 14, marginTop: 8 }}>
            <Pressable onPress={() => { wipe(); setConfirm(false); }}><Text style={s.danger}>Yes, reset everything</Text></Pressable>
            <Pressable onPress={() => setConfirm(false)}><Text style={s.link}>Cancel</Text></Pressable>
          </View>
        ) : (
          <Pressable onPress={reset} style={s.linkHit} accessibilityLabel="Reset app"><Text style={s.danger}>Delete all data</Text></Pressable>
        )}
      </View>

      <View style={[s.card, { backgroundColor: '#F8F1E4' }]}>
        <Text style={s.title}>Good to know</Text>
        <Text style={s.small}>
          Divi Mood is for general wellness tracking. Phase dates, mood tendencies, the estimate meter, and reminders are not medical advice, not a diagnosis, and not a method of birth control. Estimates can be wrong, especially when cycles vary.
        </Text>
        <Text style={s.small}>Dates are calendar estimates that place ovulation about 14 days before the next period. Read more:</Text>
        <Pressable onPress={() => Linking.openURL('https://www.nhs.uk/conditions/periods/fertility-in-the-menstrual-cycle/')} style={s.linkHit}><Text style={s.link}>NHS: fertility in the menstrual cycle</Text></Pressable>
        <Pressable onPress={() => Linking.openURL('https://womenshealth.gov/menstrual-cycle/your-menstrual-cycle')} style={s.linkHit}><Text style={s.link}>womenshealth.gov: your menstrual cycle</Text></Pressable>
      </View>
    </ScrollView>
  );
}

function Toggle({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <View style={s.row}>
      <Text style={[s.lbl, { flex: 1, paddingRight: 8 }]}>{label}</Text>
      <Pressable onPress={onPress} accessibilityLabel={label} accessibilityRole="switch" accessibilityState={{ checked: on }} style={[s.pill, on && { backgroundColor: C.solid }]}>
        <Text style={{ fontWeight: '800', color: on ? '#fff' : C.ink }}>{on ? 'On' : 'Off'}</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 18, paddingBottom: 36 },
  h: { ...serif, fontSize: 36, color: C.ink, marginBottom: 8, marginTop: 8 },
  card: { backgroundColor: C.card, borderRadius: 22, padding: 16, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  lbl: { color: C.ink, fontWeight: '600', fontSize: 15 },
  step: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.pinkSoft, alignItems: 'center', justifyContent: 'center' },
  stepTxt: { fontSize: 20, color: C.pink, fontWeight: '800', marginTop: -2 },
  val: { fontSize: 17, fontWeight: '800', color: C.ink, minWidth: 26, textAlign: 'center' },
  title: { fontSize: 16, fontWeight: '800', color: C.ink, marginBottom: 6 },
  small: { fontSize: 13, color: C.sub, lineHeight: 19, marginTop: 6 },
  link: { color: C.pink, fontWeight: '700', fontSize: 15 },
  linkHit: { paddingVertical: 8 },
  danger: { color: C.danger, fontWeight: '700', fontSize: 15 },
  soft: { backgroundColor: C.cta, borderRadius: 18, paddingVertical: 12, alignItems: 'center' },
  softTxt: { color: C.ctaText, fontWeight: '800', fontSize: 16 },
  solid: { backgroundColor: C.solid, borderRadius: 18, paddingVertical: 12, alignItems: 'center' },
  solidTxt: { color: '#fff', fontWeight: '800', fontSize: 16 },
  outline: { marginTop: 10, borderRadius: 14, borderWidth: 1.5, borderColor: C.pinkSoft, paddingVertical: 10, alignItems: 'center' },
  outlineTxt: { color: C.pink, fontWeight: '800', fontSize: 15 },
  pill: { minWidth: 64, borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: C.pinkSoft, alignItems: 'center' },
  input: { marginTop: 8, backgroundColor: '#F7F8FC', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, color: C.ink, fontSize: 15 },
});
