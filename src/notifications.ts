import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { planDailyAlerts, planLateAlerts, type AlertPerson } from './engine/alerts';
import { parse, todayStr } from './engine/cycle';
import { capNotificationsPerDay } from './engine/notificationCap';
import { planWellnessTips } from './engine/wellnessTips';
import { ALERTS_KEY, REMINDERS_KEY, TIPS_KEY } from './engine/persist';
import { clearPushChoice } from './pushChoice';
import {
  DEFAULT_REMINDER_PREFS,
  mergeReminderPrefs,
  planDailyLogReminders,
  planPeriodReminders,
  planPillReminders,
  type ReminderPrefs,
} from './engine/reminders';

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

let reminderPrefs: ReminderPrefs = { ...DEFAULT_REMINDER_PREFS };
const reminderListeners = new Set<(p: ReminderPrefs) => void>();
AsyncStorage.getItem(REMINDERS_KEY).then((v) => {
  if (!v) return;
  try {
    reminderPrefs = mergeReminderPrefs(JSON.parse(v));
    // Keep tips/moodAlerts flags aligned with legacy toggles when present
    reminderPrefs = {
      ...reminderPrefs,
      moodAlerts: enabled,
      tips: tipState.on,
    };
    reminderListeners.forEach((l) => l(reminderPrefs));
  } catch { /* keep default */ }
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
    reminderPrefs = { ...reminderPrefs, moodAlerts: v };
    AsyncStorage.setItem(REMINDERS_KEY, JSON.stringify(reminderPrefs)).catch(() => {});
    reminderListeners.forEach((l) => l(reminderPrefs));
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
    reminderPrefs = { ...reminderPrefs, tips: v };
    AsyncStorage.setItem(REMINDERS_KEY, JSON.stringify(reminderPrefs)).catch(() => {});
    reminderListeners.forEach((l) => l(reminderPrefs));
  }, []);
  return [on, set];
}

export function useReminderPrefs(): [ReminderPrefs, (patch: Partial<ReminderPrefs>) => void] {
  const [prefs, setPrefs] = useState(reminderPrefs);
  useEffect(() => {
    const l = (p: ReminderPrefs) => setPrefs(p);
    reminderListeners.add(l);
    return () => { reminderListeners.delete(l); };
  }, []);
  const set = useCallback((patch: Partial<ReminderPrefs>) => {
    reminderPrefs = mergeReminderPrefs({ ...reminderPrefs, ...patch });
    AsyncStorage.setItem(REMINDERS_KEY, JSON.stringify(reminderPrefs)).catch(() => {});
    reminderListeners.forEach((l) => l(reminderPrefs));
    if (typeof patch.moodAlerts === 'boolean') {
      enabled = patch.moodAlerts;
      AsyncStorage.setItem(KEY, enabled ? '1' : '0').catch(() => {});
      listeners.forEach((l) => l(enabled));
    }
    if (typeof patch.tips === 'boolean') {
      tipState = { on: patch.tips, anchor: tipState.anchor || (patch.tips ? todayStr() : '') };
      AsyncStorage.setItem(TIPS_KEY, JSON.stringify(tipState)).catch(() => {});
      tipListeners.forEach((l) => l(tipState));
    }
  }, []);
  return [prefs, set];
}

export function getReminderPrefs(): ReminderPrefs {
  return reminderPrefs;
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

export function clearReminderPrefs(): void {
  reminderPrefs = { ...DEFAULT_REMINDER_PREFS };
  AsyncStorage.removeItem(REMINDERS_KEY).catch(() => {});
  clearPushChoice();
  reminderListeners.forEach((l) => l(reminderPrefs));
}

/** Android starts OneSignal only once notifications are allowed. iPhone starts it in App.tsx. */
function connectPushOnAndroid(): void {
  if (Platform.OS !== 'android') return;
  void import('./onesignal').then((m) => m.initOneSignal()).catch(() => {});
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

/** Ask once with a clear reason. Returns whether permission is granted. */
export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    return allowed(true);
  } catch {
    return false;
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
const TIP_SLOTS = 8;
const CYCLE_SLOTS = 24;
const MOOD_SLOTS = 28;

let chain: Promise<unknown> = Promise.resolve();

/**
 * Replaces pending local notifications.
 * Mood alerts stay on their existing hours. Cycle reminders and daily/pill nudges
 * are recomputed whenever data or prefs change.
 */
export function syncScheduledNotifications(people: AlertPerson[], alertsOn: boolean, tipsOn: boolean, ask = false): Promise<void> {
  const prefs = {
    ...reminderPrefs,
    moodAlerts: alertsOn,
    tips: tipsOn,
  };
  const run = chain.then(() => syncBody(people, prefs, ask));
  chain = run.catch(() => {});
  return run;
}

async function syncBody(people: AlertPerson[], prefs: ReminderPrefs, ask: boolean): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    void import('./onesignal').then((m) => {
      m.syncOneSignalReminderTags({
        periodExpected: prefs.periodExpected,
        fertileWindow: prefs.fertileWindow,
        dailyMood: prefs.moodAlerts || prefs.dailyLog,
      });
    }).catch(() => {});
    await Notifications.cancelAllScheduledNotificationsAsync();
    const anyOn = prefs.moodAlerts || prefs.tips || prefs.periodExpected || prefs.periodStartDay
      || prefs.fertileWindow || prefs.lateCheckIn || prefs.dailyLog || prefs.pill;
    if (!anyOn) return;
    const ok = await allowed(ask);
    if (!ok) return;
    connectPushOnAndroid();
    // Helpful set: period expected, fertile window, daily mood/log — capped to 2–3/day.
    // Heads-ups are skipped to avoid local + push spam with OneSignal.
    const cycleCount = await scheduleCycle(people, prefs, CYCLE_SLOTS);
    if (prefs.moodAlerts) await scheduleMood(people, Math.max(6, MOOD_SLOTS - Math.max(0, cycleCount - 16)));
    if (prefs.tips) await scheduleTips();
  } catch { /* notifications are best-effort; never crash the app */ }
}

async function scheduleOne(id: string, title: string, body: string, date: Date, kind: string): Promise<boolean> {
  if (date.getTime() <= Date.now()) return false;
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title, body, sound: true, data: { kind } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
  });
  return true;
}

async function scheduleCycle(people: AlertPerson[], prefs: ReminderPrefs, cap: number): Promise<number> {
  const planned = capNotificationsPerDay([
    ...planPeriodReminders(people, prefs),
    ...planDailyLogReminders(prefs, todayStr(), 10),
    ...planPillReminders(prefs, todayStr(), 10),
  ]).slice(0, cap);
  let n = 0;
  for (const a of planned) {
    const d = parse(a.date);
    d.setHours(a.hour, a.minute, 0, 0);
    const ok = await scheduleOne(
      `divi-cycle-${a.kind}-${a.date}-${a.hour}${a.minute}-${slug(a.name)}`,
      a.title,
      a.body,
      d,
      a.kind,
    );
    if (ok) n++;
  }
  return n;
}

async function scheduleMood(people: AlertPerson[], cap: number): Promise<number> {
  // Daily mood check-in only (no evening heads-ups) — keeps helpful volume ≤ 2–3/day with cycle notes.
  const all = [
    ...(prefsLateDisabled(people) ? [] : planLateAlerts(people).map((a) => ({ a, hour: 10, kind: 'l' }))),
    ...planDailyAlerts(people).map((a) => ({ a, hour: 14, kind: 'd' })),
  ].sort((x, y) => (x.a.date + String(x.hour).padStart(2, '0')).localeCompare(y.a.date + String(y.hour).padStart(2, '0')));
  const capped = capNotificationsPerDay(
    all.map(({ a, hour, kind }) => ({ date: a.date, hour, kind: kind === 'd' ? 'mood' : 'late', a, rawKind: kind })),
  ).slice(0, cap);
  let n = 0;
  for (const row of capped) {
    const d = parse(row.date);
    d.setHours(row.hour, 0, 0, 0);
    const ok = await scheduleOne(
      `divi-mood-${row.rawKind}-${row.date}-${row.hour}-${slug(row.a.name)}`,
      row.a.title,
      row.a.body,
      d,
      'mood',
    );
    if (ok) n++;
  }
  return n;
}

function prefsLateDisabled(_people: AlertPerson[]): boolean {
  // Late check-ins are handled by planPeriodReminders when lateCheckIn is on;
  // skip the legacy late planner to avoid duplicates.
  return reminderPrefs.lateCheckIn;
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
    await scheduleOne(`divi-tip-${tip.date}`, tip.title, tip.body, d, 'tip');
  }
}

/** @deprecated Use syncScheduledNotifications so tips are not wiped by a mood-only reschedule. */
export async function syncMoodAlerts(people: AlertPerson[], on: boolean, ask = false): Promise<void> {
  return syncScheduledNotifications(people, on, getTipState().on, ask);
}
