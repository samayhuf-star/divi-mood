import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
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
import { C, cardShadow, serif } from './src/theme';
import PersonForm from './src/components/PersonForm';
import MoodPicker from './src/components/MoodPicker';
import TipsSheet from './src/components/TipsSheet';
import LockScreen from './src/components/LockScreen';
import { CalendarIcon, GearIcon, HomeIcon, JournalIcon, PeopleIcon } from './src/components/Icons';
import { useAlertSetting, useTipSetting, syncScheduledNotifications, cancelMoodAlerts } from './src/notifications';
import { todayStr } from './src/engine/cycle';
import { appRoute } from './src/engine/gate';
import { PRO_PERSON_SLOTS, shouldShowCycleMilestonePaywall } from './src/engine/entitlement';
import { ANDROID_FREE_WITH_ADS, ANDROID_NO_PAYWALL, hasAllFeatures as computeHasAllFeatures, showRemoveAds } from './src/androidFree';
import { syncWidget } from './src/widgetSync';
import { getSlots, initPurchases, isPremium, onEntitlementChange, restorePurchases } from './src/purchases';
import { RESTORE_NONE_MESSAGE } from './src/engine/purchaseOutcome';
import { initOneSignal } from './src/onesignal';
import { initAnalytics, trackOnboardingComplete, trackOnboardingStart, type PaywallPlacement } from './src/analytics';
import { getLockSettings, isLockLoaded, subscribeLock } from './src/appLock';
import {
  getPaywallPrefs,
  isPaywallPrefsLoaded,
  markCycleMilestonePaywallShown,
  markPostOnboardingPaywallSeen,
  subscribePaywallPrefs,
} from './src/paywallPrefs';
import { initAds } from './src/ads/init';
import { AdBanner } from './src/ads/AdBanner';
import { maybeShowInterstitial, preloadInterstitial } from './src/ads/interstitial';
import { loadAdSessionState, markAdSessionCompleted } from './src/ads/session';
import { maybeShowAppOpen, preloadAppOpen } from './src/ads/appOpen';
import { setAdContext } from './src/ads/fullscreen';
import { loadAdRemoteConfig } from './src/ads/remoteConfig';
import { shouldShowBanner } from './src/engine/adGate';

type Tab = 'home' | 'calendar' | 'journal' | 'partner' | 'settings';
const TABS: { id: Tab; label: string; Icon: (p: { color: string }) => React.ReactNode }[] = [
  { id: 'home', label: 'Home', Icon: HomeIcon },
  { id: 'calendar', label: 'Calendar', Icon: CalendarIcon },
  { id: 'journal', label: 'Journal', Icon: JournalIcon },
  { id: 'partner', label: 'Partner', Icon: PeopleIcon },
  { id: 'settings', label: 'Settings', Icon: GearIcon },
];

function Root() {
  const { ready, onboarded, onboardingVersion, profiles, addProfile, restartProfile, finishOnboarding, activeId, name: activeName, mode: activeMode, moods, setMood, periodStarts } = useStore();
  const [alertsOn] = useAlertSetting();
  const [tipsOn, setTipsOn] = useTipSetting();
  const [adding, setAdding] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [slots, setSlots] = useState(Platform.OS === 'web' ? 99 : ANDROID_FREE_WITH_ADS ? PRO_PERSON_SLOTS : 1);
  const [tab, setTab] = useState<Tab>('home');
  // premium = real store entitlement (App Store / Google Play). It drives ad gating: any Divi Plus plan removes all ads.
  const [premium, setPremium] = useState(Platform.OS === 'web');
  // hasAllFeatures = feature gating. Always true on Android (free with ads); same as premium elsewhere.
  const hasAllFeatures = computeHasAllFeatures(premium);
  const [entitlementReady, setEntitlementReady] = useState(Platform.OS === 'web');
  const [paywall, setPaywall] = useState(false);
  const [paywallPlacement, setPaywallPlacement] = useState<PaywallPlacement>('unknown');
  const [paywallPrefs, setPaywallPrefs] = useState(getPaywallPrefs());
  const [paywallPrefsReady, setPaywallPrefsReady] = useState(isPaywallPrefsLoaded());
  const [moodOpen, setMoodOpen] = useState(false);
  const [tipsOpen, setTipsOpen] = useState(false);
  const [lockEnabled, setLockEnabled] = useState(getLockSettings().enabled);
  const [unlocked, setUnlocked] = useState(!getLockSettings().enabled);
  const onboardingTracked = useRef(false);

  useEffect(() => {
    initPurchases();
    const prefetchFrame = requestAnimationFrame(() => { void import('./src/purchases').then((m) => m.prefetchProducts()); });
    initOneSignal();
    initAnalytics();
    initAds();
    loadAdRemoteConfig();
    void loadAdSessionState();
    if (Platform.OS !== 'web') {
      isPremium().then((p) => { setPremium(p); setEntitlementReady(true); }).catch(() => setEntitlementReady(true));
      getSlots().then(setSlots);
    }
    const offEntitlement = onEntitlementChange((p, n) => { setPremium(p); setSlots(n); });
    return () => {
      cancelAnimationFrame(prefetchFrame);
      offEntitlement();
    };
  }, []);

  useEffect(() => {
    preloadInterstitial(premium);
    preloadAppOpen(premium);
  }, [premium]);

  useEffect(() => subscribePaywallPrefs((p) => {
    setPaywallPrefs(p);
    setPaywallPrefsReady(true);
  }), []);

  const prevLockEnabled = useRef(getLockSettings().enabled);
  useEffect(() => subscribeLock((s) => {
    const wasEnabled = prevLockEnabled.current;
    prevLockEnabled.current = s.enabled;
    setLockEnabled(s.enabled);
    if (!s.enabled) { setUnlocked(true); return; }
    // Re-lock only when the stored settings load at startup with the lock on.
    // Turning the PIN on, changing it or toggling Face ID happens after the
    // user has unlocked, so keep the app unlocked in those cases.
    if (!wasEnabled && !isLockLoaded()) setUnlocked(false);
  }), []);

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
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        run();
        if (Platform.OS !== 'web') {
          void refreshPurchases().catch(() => {});
        }
      }
      if (state === 'background') {
        void markAdSessionCompleted();
        if (lockEnabled) setUnlocked(false);
      }
    });
    return () => sub.remove();
  }, [ready, onboarded, profiles, alertsOn, tipsOn, lockEnabled]);

  useEffect(() => {
    if (!ready || !onboarded) return;
    const a = profiles.find((p) => p.id === activeId) ?? profiles[0];
    if (a) syncWidget({ name: a.name, mode: a.mode, starts: startsFromFlows(a.flows), settings: a.settings });
  }, [ready, onboarded, profiles, activeId]);

  useEffect(() => {
    if (ANDROID_NO_PAYWALL) return; // Android: no cycle-milestone paywall.
    if (!ready || !onboarded || premium || !paywallPrefsReady) return;
    if (shouldShowCycleMilestonePaywall({
      entitled: premium,
      cycleCount: periodStarts.length,
      cyclePaywallShown: paywallPrefs.cycleMilestoneShown,
    })) {
      markCycleMilestonePaywallShown();
      setPaywallPlacement('cycle_milestone');
      setPaywall(true);
    }
  }, [ready, onboarded, premium, periodStarts.length, paywallPrefs.cycleMilestoneShown, paywallPrefsReady]);

  const refreshPurchases = async () => {
    if (Platform.OS === 'web') { setPremium(true); setSlots(99); return; }
    setPremium(await isPremium());
    setSlots(await getSlots());
  };
  const unlock = (placement: PaywallPlacement = 'pro_feature') => {
    if (ANDROID_NO_PAYWALL) return; // Android: free with ads, never show a paywall.
    setPaywallPlacement(placement);
    setPaywall(true);
  };
  const addPerson = async () => {
    const n = Platform.OS === 'web' ? 99 : ANDROID_FREE_WITH_ADS ? PRO_PERSON_SLOTS : await getSlots();
    setSlots(n);
    if (profiles.length >= n) { unlock('pro_feature'); return; }
    setAdding(true);
  };
  const restore = async () => {
    if (await restorePurchases()) {
      setPremium(true);
      return;
    }
    Alert.alert('Restore Purchases', RESTORE_NONE_MESSAGE);
  };

  const dismissPostOnboardingPaywall = () => {
    markPostOnboardingPaywallSeen();
    setTab('home');
  };

  const header = { tipsOn, onTips: () => setTipsOpen(true), onInvite: () => setTab('partner') };
  const route = appRoute({
    ready: ready && paywallPrefsReady,
    entitlementReady,
    onboardingVersion,
    onboarded,
    hasProfile: profiles.length > 0,
    entitled: premium,
    paywallSeenAfterOnboarding: paywallPrefs.seenAfterOnboarding,
  });

  // Keep the shared full-screen ad gate aware of onboarding, paywall and lock state.
  const postOnboardingPaywall = route === 'paywall';
  const lockShowing = lockEnabled && !unlocked;
  useEffect(() => {
    setAdContext({
      entitled: premium,
      onboarding: route !== 'app',
      paywallVisible: paywall || postOnboardingPaywall,
      locked: lockShowing,
    });
  }, [route, premium, paywall, postOnboardingPaywall, lockShowing]);

  // App-open ad on cold start (never on the first launch; shared full-screen cap applies).
  const coldStartAppOpenTried = useRef(false);
  useEffect(() => {
    // Wait for the store entitlement so a paying user never gets an app-open ad on cold start.
    if (coldStartAppOpenTried.current || route !== 'app' || lockShowing || paywall || !entitlementReady) return;
    coldStartAppOpenTried.current = true;
    const t = setTimeout(() => { void maybeShowAppOpen(); }, 800);
    return () => clearTimeout(t);
  }, [route, lockShowing, paywall, entitlementReady]);

  // App-open ad when returning from the background.
  const wentBackground = useRef(false);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') wentBackground.current = true;
      if (state === 'active' && wentBackground.current) {
        wentBackground.current = false;
        void maybeShowAppOpen();
      }
    });
    return () => sub.remove();
  }, []);


  if (route === 'loading') {
    return (
      <LinearGradient colors={['#E4EEF8', '#F7F3FB']} style={s.center}>
        <ActivityIndicator color={C.pink} />
      </LinearGradient>
    );
  }
  if (route === 'onboarding') {
    if (!onboardingTracked.current) {
      onboardingTracked.current = true;
      trackOnboardingStart();
    }
    return (
      <Onboarding
        onDone={() => { trackOnboardingComplete(); }}
      />
    );
  }
  if (route === 'paywall' && ANDROID_NO_PAYWALL && (!onboarded || profiles.length === 0)) {
    // Android: skip the post-onboarding paywall but still run cycle setup when no profile exists yet.
    return (
      <LinearGradient colors={['#E4EEF8', '#F4F7FB', '#F7F3FB']} style={{ flex: 1 }}>
        <SafeAreaView style={s.sheet} edges={['top', 'bottom']}>
          <Text style={s.sheetTitle}>Set up your cycle</Text>
          <PersonForm mode="self" submitLabel="Continue" onSubmit={(p) => { finishOnboarding(p); }} />
        </SafeAreaView>
      </LinearGradient>
    );
  }
  if (route === 'paywall' && !ANDROID_NO_PAYWALL) {
    return (
      <Paywall
        asScreen
        visible
        placement="post_onboarding"
        onClose={dismissPostOnboardingPaywall}
        onChanged={async () => {
          await refreshPurchases();
          markPostOnboardingPaywallSeen();
        }}
      />
    );
  }
  if (route === 'setup') {
    return (
      <LinearGradient colors={['#E4EEF8', '#F4F7FB', '#F7F3FB']} style={{ flex: 1 }}>
        <SafeAreaView style={s.sheet} edges={['top', 'bottom']}>
          <Text style={s.sheetTitle}>Set up your cycle</Text>
          <PersonForm mode="self" submitLabel="Continue" onSubmit={(p) => { finishOnboarding(p); }} />
        </SafeAreaView>
      </LinearGradient>
    );
  }

  if (lockEnabled && !unlocked) {
    return <LockScreen onUnlock={() => setUnlocked(true)} />;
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
  else if (tab === 'calendar') body = <Cycle {...header} premium={hasAllFeatures} onUnlock={() => unlock('pro_feature')} />;
  else if (tab === 'journal') body = <Journal {...header} premium={premium} onMood={() => setMoodOpen(true)} />;
  else if (tab === 'partner') body = <Partner tipsOn={tipsOn} onTips={() => setTipsOpen(true)} onAdd={addPerson} slots={slots} />;
  else body = <Settings premium={premium} featuresUnlocked={hasAllFeatures} onUnlock={() => unlock('settings')} onRestore={restore} onRestart={() => setRestarting(true)} />;

  return (
    <LinearGradient colors={['#E7F0FA', '#F4F7FB', '#F6F1FA']} locations={[0, 0.55, 1]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        {body}
      </SafeAreaView>
      {!restarting && !adding && !paywall && showRemoveAds(premium) && shouldShowBanner({ entitled: premium, tab }) && (
        <View style={{ alignItems: 'flex-end', paddingHorizontal: 14, paddingBottom: 4 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Remove ads with Divi Plus"
            onPress={() => unlock('remove_ads')}
            hitSlop={8}
            style={{ paddingHorizontal: 12, height: 28, borderRadius: 14, backgroundColor: '#E7F0FF', justifyContent: 'center' }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: C.solid }}>Remove ads</Text>
          </Pressable>
        </View>
      )}
      {!restarting && !adding && !paywall && shouldShowBanner({ entitled: premium, tab }) && (
        <AdBanner entitled={premium} />
      )}
      {!restarting && !adding && (
        <SafeAreaView edges={['bottom']} style={s.tabSafe}>
          <View style={[s.tabs, cardShadow]}>
            {TABS.map((t) => {
              const on = tab === t.id;
              const color = on ? C.solid : C.sub;
              return (
                <Pressable key={t.id} style={s.tab} onPress={() => setTab(t.id)} accessibilityRole="tab" accessibilityLabel={t.label} accessibilityState={{ selected: on }}>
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
          void maybeShowInterstitial(premium);
        }}
      />
      <TipsSheet
        visible={tipsOpen}
        on={tipsOn}
        onChange={setTipsOn}
        onClose={() => setTipsOpen(false)}
        onSettings={() => { setTipsOpen(false); setTab('settings'); }}
      />
      <Paywall
        visible={paywall && !ANDROID_NO_PAYWALL}
        placement={paywallPlacement}
        onClose={() => setPaywall(false)}
        onChanged={refreshPurchases}
      />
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
