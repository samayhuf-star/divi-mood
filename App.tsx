import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, AppState, BackHandler, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StoreProvider, useStore, startsFromFlows } from './src/store';
import Onboarding from './src/screens/Onboarding';
import Home from './src/screens/Home';
import Cycle from './src/screens/Cycle';
import Journal from './src/screens/Journal';
import Partner from './src/screens/Partner';
import Settings from './src/screens/Settings';
import Paywall from './src/screens/Paywall';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { freeState, isFreeTab } from './src/engine/freeWindow';
import { C, cardShadow, serif } from './src/theme';
import PersonForm from './src/components/PersonForm';
import MoodPicker from './src/components/MoodPicker';
import TipsSheet from './src/components/TipsSheet';
import { CalendarIcon, GearIcon, HomeIcon, JournalIcon, PeopleIcon } from './src/components/Icons';
import { useAlertSetting, useTipSetting, syncScheduledNotifications, cancelMoodAlerts } from './src/notifications';
import { todayStr } from './src/engine/cycle';
import { appRoute } from './src/engine/gate';
import { TOUR_STEPS } from './src/engine/tour';
import { syncWidget } from './src/widgetSync';
import { getSlots, initPurchases, isPremium, onEntitlementChange, restorePurchases, setPurchaseAttributes } from './src/purchases';
import { initOneSignal } from './src/onesignal';
import AppTour, { useTour } from './src/components/AppTour';
import { backAction } from './src/engine/backNav';
import { useExitConfirmSetting } from './src/exitPrompt';
import { maybeAskForReview } from './src/review';

type Tab = 'home' | 'calendar' | 'journal' | 'partner' | 'settings';
const TABS: { id: Tab; label: string; Icon: (p: { color: string }) => React.ReactNode }[] = [
  { id: 'home', label: 'Home', Icon: HomeIcon },
  { id: 'calendar', label: 'Calendar', Icon: CalendarIcon },
  { id: 'journal', label: 'Journal', Icon: JournalIcon },
  { id: 'partner', label: 'Partner', Icon: PeopleIcon },
  { id: 'settings', label: 'Settings', Icon: GearIcon },
];

const FREE_START_KEY = 'divi-free-start-v1';
const TOUR_TAB: Tab[] = TOUR_STEPS.map((step) => step.tab);

function Root() {
  const { ready, onboarded, onboardingVersion, profiles, addProfile, restartProfile, activeId, name: activeName, mode: activeMode, moods, setMood } = useStore();
  const [alertsOn] = useAlertSetting();
  const [tipsOn, setTipsOn] = useTipSetting();
  const [adding, setAdding] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [slots, setSlots] = useState(Platform.OS === 'web' ? 99 : 1);
  const [tab, setTab] = useState<Tab>('home');
  const [premium, setPremium] = useState(Platform.OS === 'web');
  const [entitlementReady, setEntitlementReady] = useState(Platform.OS === 'web');
  const [paywall, setPaywall] = useState(false);
  /** When the first paywall was closed. undefined while loading, null if never. */
  const [freeStart, setFreeStart] = useState<number | null | undefined>(Platform.OS === 'web' ? null : undefined);
  const [moodOpen, setMoodOpen] = useState(false);
  const [tipsOpen, setTipsOpen] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(FREE_START_KEY)
      .then((v) => { const n = v ? Number(v) : NaN; setFreeStart(Number.isFinite(n) ? n : null); })
      .catch(() => setFreeStart(null));
  }, []);

  useEffect(() => {
    initPurchases();
    initOneSignal();
    if (Platform.OS !== 'web') {
      isPremium().then((p) => { setPremium(p); setEntitlementReady(true); }).catch(() => setEntitlementReady(true));
      getSlots().then(setSlots);
    }
    return onEntitlementChange((p, n) => { setPremium(p); setSlots(n); });
  }, []);
  useEffect(() => {
    if (onboarded) setPurchaseAttributes({ people: profiles.length, mode: profiles[0]?.mode ?? 'self', alerts: alertsOn });
  }, [onboarded, profiles.length, alertsOn]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ready) return;
    const run = () => {
      if (!onboarded) { cancelMoodAlerts(); return; }
      syncScheduledNotifications(
        profiles.map((p) => ({ name: p.name, mode: p.mode, starts: startsFromFlows(p.flows), settings: p.settings })),
        alertsOn,
        tipsOn,
        true,
      );
    };
    run();
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') run(); });
    return () => sub.remove();
  }, [ready, onboarded, profiles, alertsOn, tipsOn]);

  useEffect(() => {
    if (!ready || !onboarded) return;
    const a = profiles.find((p) => p.id === activeId) ?? profiles[0];
    if (a) syncWidget({ name: a.name, mode: a.mode, starts: startsFromFlows(a.flows), settings: a.settings });
  }, [ready, onboarded, profiles, activeId]);

  const refreshPurchases = async () => {
    if (Platform.OS === 'web') { setPremium(true); setSlots(99); return; }
    setPremium(await isPremium());
    setSlots(await getSlots());
  };
  const unlock = () => setPaywall(true);
  const startFree = () => {
    const t = Date.now();
    setFreeStart(t);
    AsyncStorage.setItem(FREE_START_KEY, String(t)).catch(() => {});
  };
  const free = freeState(freeStart);
  const locked = !premium; // free mode: Partner, tips and invite open the paywall
  const addPerson = async () => {
    const n = Platform.OS === 'web' ? 99 : await getSlots();
    setSlots(n);
    if (profiles.length >= n) { setPaywall(true); return; }
    setAdding(true);
  };
  const restore = async () => { if (await restorePurchases()) setPremium(true); };

  const header = locked
    ? { tipsOn, onTips: unlock, onInvite: unlock }
    : { tipsOn, onTips: () => setTipsOpen(true), onInvite: () => setTab('partner') };
  const route = appRoute({
    ready,
    entitlementReady,
    onboardingVersion,
    onboarded,
    hasProfile: profiles.length > 0,
    entitled: premium,
    free,
  });

  const tour = useTour(route === 'app' && !restarting && !adding);
  const [confirmExit] = useExitConfirmSetting();
  const touring = tour.step !== null;

  // Android back button: close a sheet or the tour, go back to Home, then ask before closing.
  useEffect(() => {
    if (Platform.OS !== 'android' || route !== 'app') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const action = backAction({ tab, sheetOpen: restarting || adding || touring, confirmExit });
      if (action === 'closeSheet') {
        if (touring) tour.finish();
        else { setRestarting(false); setAdding(false); }
        return true;
      }
      if (action === 'goHome') { setTab('home'); return true; }
      if (action === 'confirmExit') {
        Alert.alert('Close Divi Mood?', 'Your moods and notes are saved on this phone.', [
          { text: 'Stay', style: 'cancel' },
          { text: 'Close', style: 'destructive', onPress: () => BackHandler.exitApp() },
        ]);
        return true;
      }
      return false; // let Android close the app
    });
    return () => sub.remove();
  }, [route, tab, restarting, adding, touring, confirmExit, tour]);

  // Keep the screen behind the tour in step with it (Partner stays put in free mode).
  useEffect(() => {
    if (tour.step === null) return;
    const id = TOUR_TAB[tour.step];
    if (id && (!locked || isFreeTab(id))) setTab(id);
  }, [tour.step]); // eslint-disable-line react-hooks/exhaustive-deps

  if (route === 'loading') {
    return (
      <LinearGradient colors={['#E4EEF8', '#F7F3FB']} style={s.center}>
        <ActivityIndicator color={C.pink} />
      </LinearGradient>
    );
  }
  if (route === 'onboarding') {
    return <Onboarding phase="slides" onDone={() => {}} />;
  }
  if (route === 'paywall') {
    return <Paywall inline visible onClose={startFree} onChanged={refreshPurchases} />;
  }
  if (route === 'setup') {
    return <Onboarding phase="setup" onDone={() => {}} />;
  }

  let body: React.ReactNode;
  if (restarting) {
    body = (
      <View style={s.sheet}>
        <Pressable onPress={() => setRestarting(false)} style={{ paddingVertical: 10 }}><Text style={s.back}>‹ Cancel</Text></Pressable>
        <Text style={s.sheetTitle}>Start over</Text>
        <PersonForm key={activeId} mode={activeMode} initialName={activeName} submitLabel="Start over" onSubmit={(p) => { restartProfile(activeId, p); setRestarting(false); setTab('home'); }} />
      </View>
    );
  } else if (adding) {
    body = (
      <View style={s.sheet}>
        <Pressable onPress={() => setAdding(false)} style={{ paddingVertical: 10 }}><Text style={s.back}>‹ Cancel</Text></Pressable>
        <Text style={s.sheetTitle}>Add a person</Text>
        <PersonForm mode="partner" submitLabel="Add and meet their penguin" onSubmit={(p) => { addProfile(p); setAdding(false); setTab('home'); }} />
      </View>
    );
  } else if (tab === 'home') body = <Home {...header} onCalendar={() => setTab('calendar')} onMood={() => setMoodOpen(true)} />;
  else if (tab === 'calendar') body = <Cycle {...header} premium={premium} onUnlock={unlock} />;
  else if (tab === 'journal') body = <Journal {...header} onMood={() => setMoodOpen(true)} />;
  else if (tab === 'partner') body = <Partner tipsOn={tipsOn} onTips={() => setTipsOpen(true)} onAdd={addPerson} slots={slots} />;
  else body = <Settings premium={premium} onUnlock={unlock} onRestore={restore} onRestart={() => setRestarting(true)} onReplayTour={() => { setTab('home'); tour.replay(); }} />;

  return (
    <LinearGradient colors={['#E7F0FA', '#F4F7FB', '#F6F1FA']} locations={[0, 0.55, 1]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        {body}
      </SafeAreaView>
      {!restarting && !adding && (
        <SafeAreaView edges={['bottom']} style={s.tabSafe}>
          <View style={[s.tabs, cardShadow]}>
            {TABS.map((t) => {
              const on = tab === t.id;
              const color = on ? C.solid : C.sub;
              return (
                <Pressable key={t.id} style={s.tab} onPress={() => (locked && !isFreeTab(t.id) ? unlock() : setTab(t.id))} accessibilityRole="tab" accessibilityLabel={t.label} accessibilityState={{ selected: on }}>
                  <View style={[s.tabIcon, on && s.tabIconOn]}>
                    <t.Icon color={color} />
                  </View>
                  <Text style={[s.tabTxt, on && { color: C.solid }]} numberOfLines={1}>{t.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </SafeAreaView>
      )}
      <MoodPicker
        visible={moodOpen}
        current={moods[todayStr()] ?? null}
        onCancel={() => setMoodOpen(false)}
        onConfirm={(level) => {
          setMood(todayStr(), level);
          setMoodOpen(false);
          maybeAskForReview(Object.keys({ ...moods, [todayStr()]: level }).length);
        }}
      />
      <TipsSheet
        visible={tipsOpen}
        on={tipsOn}
        onChange={setTipsOn}
        onClose={() => setTipsOpen(false)}
        onSettings={() => { setTipsOpen(false); setTab('settings'); }}
      />
      <Paywall visible={paywall} onClose={() => setPaywall(false)} onChanged={refreshPurchases} />
      {touring && !restarting && !adding && <AppTour step={tour.step as number} onNext={tour.next} onSkip={tour.finish} />}
    </LinearGradient>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <StoreProvider>
        <Root />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sheet: { flex: 1, paddingHorizontal: 22, paddingBottom: 16 },
  sheetTitle: { ...serif, fontSize: 32, color: C.ink, textAlign: 'center' },
  back: { color: C.pink, fontWeight: '700', fontSize: 16 },
  tabSafe: { backgroundColor: 'transparent' },
  tabs: { flexDirection: 'row', backgroundColor: '#fff', marginHorizontal: 14, marginBottom: 8, borderRadius: 28, paddingVertical: 8, paddingHorizontal: 4 },
  tab: { flex: 1, alignItems: 'center', gap: 2 },
  tabIcon: { width: 36, height: 28, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tabIconOn: { backgroundColor: '#E7F0FF' },
  tabTxt: { fontSize: 10, fontWeight: '700', color: C.sub },
});
