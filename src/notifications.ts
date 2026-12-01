import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { planDailyAlerts, planHeadsUps, planLateAlerts, type AlertPerson } from './engine/alerts';
import { parse, todayStr } from './engine/cycle';
import { planWellnessTips } from './engine/wellnessTips';
import { ALERTS_KEY, TIPS_KEY } from './engine/persist';

const KEY = ALERTS_KEY;
let enabled = true;
const listeners = new Set<(v: boolean) => void>();
AsyncStorage.getItem(KEY).then((v) => { if (v === '0') { enabled = false; listeners.forEach((l) => l(false)); } }).catch(() => {});

interface TipState { on: boolean; anchor: string }
let tipState: TipState = { on: true, anchor: '' };
const tipListeners = new Set<(v: TipState) => void>();
AsyncStorage.getItem(TIPS_KEY).then((v) => {
  if (!v) return;
  try {
    const p = JSON.parse(v);
    if (typeof p?.on === 'boolean') {
      tipState = { on: p.on, anchor: typeof p.anchor === 'string' ? p.anchor : '' };
      tipListeners.forEach((l) => l(tipState));
    }
  } catch { /* keep the default */ }
}).catch(() => {});

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

/** Mood-change alerts on/off, remembered on the device. */
export function useAlertSetting(): [boolean, (v: boolean) => void] {
  const [on, setOn] = useState(enabled);
  useEffect(() => { listeners.add(setOn); return () => { listeners.delete(setOn); }; }, []);
  const set = useCallback((v: boolean) => {
    enabled = v;
    AsyncStorage.setItem(KEY, v ? '1' : '0').catch(() => {});
    listeners.forEach((l) => l(v));
  }, []);
  return [on, set];
}

/** Wellness tips on/off. The anchor keeps the 2–3 day rotation stable across launches. */
export function useTipSetting(): [boolean, (v: boolean) => void] {
  const [on, setOn] = useState(tipState.on);
  useEffect(() => {
    const l = (s: TipState) => setOn(s.on);
    tipListeners.add(l);
    return () => { tipListeners.delete(l); };
  }, []);
  const set = useCallback((v: boolean) => {
    tipState = { on: v, anchor: tipState.anchor || (v ? todayStr() : '') };
    AsyncStorage.setItem(TIPS_KEY, JSON.stringify(tipState)).catch(() => {});
    tipListeners.forEach((l) => l(tipState));
  }, []);
  return [on, set];
}

export function getTipState(): TipState {
  return tipState;
}

/** Clears the tips preference so Reset returns to the fresh default. */
export function clearTipPreference(): void {
  tipState = { on: true, anchor: '' };
  AsyncStorage.removeItem(TIPS_KEY).catch(() => {});
  tipListeners.forEach((l) => l(tipState));
}

async function allowed(ask: boolean): Promise<boolean> {
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!ask || !cur.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

export async function notificationPermission(): Promise<'granted' | 'denied' | 'undetermined'> {
  if (Platform.OS === 'web') return 'denied';
  try {
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return 'granted';
    if (!cur.canAskAgain) return 'denied';
    return 'undetermined';
  } catch {
    return 'undetermined';
  }
}

/** Cancels every pending local notification (mood alerts and wellness tips). */
export async function cancelMoodAlerts(): Promise<void> {
  if (Platform.OS === 'web') return;
  try { await Notifications.cancelAllScheduledNotificationsAsync(); } catch { /* best-effort */ }
}

export async function cancelAllMoodAlerts(): Promise<void> {
  return cancelMoodAlerts();
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 12) || 'p';

/** iOS keeps about 64 pending local notifications. Tips reserve the last slots. */
const TIP_SLOTS = 10;
const MOOD_SLOTS = 52;

let chain: Promise<unknown> = Promise.resolve();

/**
 * Replaces pending local notifications.
 * Mood alerts stay on their existing hours. Wellness tips are a separate 2–3 day queue,
 * recomputed from the saved anchor and topped up whenever this runs (including foreground).
 */
export function syncScheduledNotifications(people: AlertPerson[], alertsOn: boolean, tipsOn: boolean, ask = false): Promise<void> {
  const run = chain.then(() => syncBody(people, alertsOn, tipsOn, ask));
  chain = run.catch(() => {});
  return run;
}

async function syncBody(people: AlertPerson[], alertsOn: boolean, tipsOn: boolean, ask: boolean): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!alertsOn && !tipsOn) return;
    const ok = await allowed(ask);
    if (!ok) return;
    if (alertsOn) await scheduleMood(people, tipsOn ? MOOD_SLOTS : 62);
    if (tipsOn) await scheduleTips();
  } catch { /* notifications are best-effort; never crash the app */ }
}

async function scheduleMood(people: AlertPerson[], cap: number): Promise<void> {
  const all = [
    ...planLateAlerts(people).map((a) => ({ a, hour: 10, kind: 'l' })),
    ...planDailyAlerts(people).map((a) => ({ a, hour: 14, kind: 'd' })),
    ...planHeadsUps(people).slice(0, 16).map((a) => ({ a, hour: 19, kind: 'h' })),
  ].sort((x, y) => (x.a.date + String(x.hour).padStart(2, '0')).localeCompare(y.a.date + String(y.hour).padStart(2, '0'))).slice(0, cap);
  for (const { a, hour, kind } of all) {
    const d = parse(a.date);
    d.setHours(hour, 0, 0, 0);
    if (d.getTime() <= Date.now()) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: `divi-mood-${kind}-${a.date}-${hour}-${slug(a.name)}`,
      content: { title: a.title, body: a.body, sound: true, data: { kind: 'mood' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: d },
    });
  }
}

async function scheduleTips(): Promise<void> {
  if (!tipState.anchor) {
    tipState = { ...tipState, anchor: todayStr() };
    AsyncStorage.setItem(TIPS_KEY, JSON.stringify(tipState)).catch(() => {});
  }
  const tips = planWellnessTips(tipState.anchor, todayStr()).slice(0, TIP_SLOTS);
  for (const tip of tips) {
    const d = parse(tip.date);
    d.setHours(tip.hour, tip.minute, 0, 0);
    if (d.getTime() <= Date.now()) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: `divi-tip-${tip.date}`,
      content: { title: tip.title, body: tip.body, sound: true, data: { kind: 'tip' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: d },
    });
  }
}

/** @deprecated Use syncScheduledNotifications so tips are not wiped by a mood-only reschedule. */
export async function syncMoodAlerts(people: AlertPerson[], on: boolean, ask = false): Promise<void> {
  return syncScheduledNotifications(people, on, getTipState().on, ask);
}
