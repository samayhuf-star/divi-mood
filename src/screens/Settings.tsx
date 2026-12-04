import React, { useEffect, useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { C, ESTIMATE, cardShadow, serif } from '../theme';
import { useStore, startsFromFlows } from '../store';
import { useSoundSetting } from '../sound';
import { useAlertSetting, useTipSetting } from '../notifications';
import type { PurchasesPackage } from 'react-native-purchases';
import { buyPackage, loadLifetimeUpgrade, openCustomerCenter } from '../purchases';
import { shareApp } from '../share';
import { rateApp } from '../review';
import { useExitConfirmSetting } from '../exitPrompt';
import { storeName } from '../engine/storeLinks';
import DoctorSummary from '../components/DoctorSummary';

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
  premium, onUnlock, onRestore, onRestart, onReplayTour,
}: {
  premium: boolean;
  onUnlock: () => void;
  onRestore: () => void;
  onRestart: () => void;
  onReplayTour: () => void;
}) {
  const [confirmExit, setConfirmExit] = useExitConfirmSetting();
  const store = storeName(Platform.OS);
  const { settings, setSettings, wipe, profiles, activeId, removeProfile, name, flows } = useStore();
  const [confirm, setConfirm] = useState(false);
  const [docOpen, setDocOpen] = useState(false);
  const [soundOn, setSoundOn] = useSoundSetting();
  const [alertsOn, setAlertsOn] = useAlertSetting();
  const [tipsOn, setTipsOn] = useTipSetting();
  // Lifetime is offered only to people who already pay (weekly, monthly or yearly).
  const [lifetime, setLifetime] = useState<PurchasesPackage | null>(null);
  const [lifetimeBusy, setLifetimeBusy] = useState(false);
  useEffect(() => {
    let live = true;
    if (premium) loadLifetimeUpgrade().then((p) => { if (live) setLifetime(p); });
    else setLifetime(null);
    return () => { live = false; };
  }, [premium]);
  const buyLifetime = async () => {
    if (!lifetime) return;
    setLifetimeBusy(true);
    const ok = await buyPackage(lifetime);
    setLifetimeBusy(false);
    if (ok) setLifetime(null);
  };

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

  return (
    <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
      <Text style={s.h}>Settings</Text>

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>Share Divi</Text>
        <Pressable style={s.soft} onPress={() => shareApp()} accessibilityLabel="Share app">
          <Text style={s.softTxt}>Share App</Text>
        </Pressable>
        <Text style={s.small}>Opens the share sheet with a note and the {store} link.</Text>
        {Platform.OS !== 'web' && (
          <Pressable style={s.outline} onPress={() => rateApp()} accessibilityLabel="Rate Divi Mood">
            <Text style={s.outlineTxt}>Rate Divi Mood</Text>
          </Pressable>
        )}
        {Platform.OS !== 'web' && <Text style={s.small}>Opens Divi Mood on {store}, where you can leave a rating or review.</Text>}
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>Help</Text>
        <Pressable onPress={onReplayTour} accessibilityLabel="Show the app tour again" style={s.outline}>
          <Text style={s.outlineTxt}>Show the app tour again</Text>
        </Pressable>
        <Text style={s.small}>A quick walk through Home, Calendar, Journal, Partner, and Settings.</Text>
        {Platform.OS === 'android' && <Toggle label="Ask before closing with the back button" on={confirmExit} onPress={() => setConfirmExit(!confirmExit)} />}
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>People ({profiles.length})</Text>
        {profiles.map((p) => (
          <View key={p.id} style={s.row}>
            <Text style={s.lbl}>{p.name}{p.id === activeId ? '  · showing' : ''}</Text>
            {profiles.length > 1 && <Pressable onPress={() => removeProfile(p.id)} accessibilityLabel={`Remove ${p.name}`}><Text style={s.danger}>Remove</Text></Pressable>}
          </View>
        ))}
        <Text style={s.small}>Each person has their own penguin. Extra people are a monthly add-on.</Text>
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>{name}&apos;s cycle</Text>
        <Step label="Typical cycle length" v={settings.cycleLength} min={21} max={45} onChange={(n) => setSettings({ cycleLength: n })} />
        <Step label="Typical period length" v={settings.periodLength} min={2} max={10} onChange={(n) => setSettings({ periodLength: n })} />
        <Text style={s.small}>Once you log real periods, Divi uses your own average. {ESTIMATE}</Text>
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
        <Text style={s.title}>Reminders</Text>
        <Toggle label="Wellness tips, every 2–3 days" on={tipsOn} onPress={() => setTipsOn(!tipsOn)} />
        <Toggle label="Daily mood note at 2 pm" on={alertsOn} onPress={() => setAlertsOn(!alertsOn)} />
        <Toggle label="Penguin sounds" on={soundOn} onPress={() => setSoundOn(!soundOn)} />
        <Text style={s.small}>Tips and mood notes are scheduled on this phone. {ESTIMATE} Turn either off any time.</Text>
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>Divi Plus {premium ? '✓' : ''}</Text>
        {!premium && (
          <Pressable style={s.solid} onPress={onUnlock} accessibilityLabel="Try Divi Plus">
            <Text style={s.solidTxt}>Try free for 7 days</Text>
          </Pressable>
        )}
        {premium && lifetime && (
          <Pressable style={s.solid} disabled={lifetimeBusy} onPress={buyLifetime} accessibilityLabel="Upgrade to Lifetime">
            <Text style={s.solidTxt}>Upgrade to Lifetime · {lifetime.product.priceString} once</Text>
          </Pressable>
        )}
        {premium && lifetime && <Text style={s.small}>A one-time purchase. Cancel your current plan in {store} so it does not renew.</Text>}
        <Pressable onPress={onRestore} style={{ paddingVertical: 10 }} accessibilityLabel="Restore purchases"><Text style={s.link}>Restore purchases</Text></Pressable>
        {Platform.OS !== 'web' && <Pressable onPress={openCustomerCenter} style={{ paddingVertical: 8 }} accessibilityLabel="Manage subscription"><Text style={s.link}>Manage subscription</Text></Pressable>}
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>Your privacy</Text>
        <Text style={s.small}>Logs stay on this phone. No account, no ads, and no selling of cycle data.</Text>
        <Pressable onPress={() => Linking.openURL('https://klenzer.online/divi-mood/privacy')} style={s.linkHit}><Text style={s.link}>Privacy policy</Text></Pressable>
        <Pressable onPress={() => Linking.openURL('https://klenzer.online/divi-mood/terms')} style={s.linkHit}><Text style={s.link}>Terms of use</Text></Pressable>
        <Pressable onPress={() => Linking.openURL('mailto:samayhuf@gmail.com')} style={s.linkHit}><Text style={s.link}>Contact support</Text></Pressable>
        {confirm ? (
          <View style={{ flexDirection: 'row', gap: 14, marginTop: 8 }}>
            <Pressable onPress={() => { wipe(); setConfirm(false); }}><Text style={s.danger}>Yes, reset everything</Text></Pressable>
            <Pressable onPress={() => setConfirm(false)}><Text style={s.link}>Cancel</Text></Pressable>
          </View>
        ) : (
          <Pressable onPress={reset} style={s.linkHit} accessibilityLabel="Reset app"><Text style={s.danger}>Reset</Text></Pressable>
        )}
      </View>

      <View style={[s.card, { backgroundColor: '#F8F1E4' }]}>
        <Text style={s.title}>Good to know</Text>
        <Text style={s.small}>
          Divi Mood is for general wellness tracking. Phase dates, mood tendencies, the estimate meter, and reminders are not medical advice, not a diagnosis, and not a method of birth control. Estimates can be wrong, especially when cycles vary.
        </Text>
      </View>
    </ScrollView>
  );
}

function Toggle({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <View style={s.row}>
      <Text style={[s.lbl, { flex: 1, paddingRight: 8 }]}>{label}</Text>
      <Pressable onPress={onPress} accessibilityLabel={label} style={[s.pill, on && { backgroundColor: C.solid }]}>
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
});
