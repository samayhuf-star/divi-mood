import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS, type CycleSettings, type DateStr, type MoodLevel, addDays, diffDays } from './engine/cycle';
import type { Flow } from './theme';
import { cancelAllMoodAlerts, clearTipPreference, clearReminderPrefs } from './notifications';
import { DATA_KEY, freshData, migrate, RESET_KEYS, type StoredData } from './engine/persist';
import { ONBOARDING_VERSION, markPastelOnboarding } from './engine/onboardingFlow';
import { logPeriodEndOnDay, logPeriodStartDays } from './engine/periodDays';
import {
  deletePeriod,
  markPeriodStarted,
  periodsFromFlows,
  setPeriodRange,
  type PeriodSpan,
} from './engine/periods';
import {
  setEnergy,
  toggleSymptom,
  type DaySymptoms,
  type EnergyLevel,
  type SymptomId,
} from './engine/symptoms';
import { clearAppLock } from './appLock';
import { clearPaywallPrefs } from './paywallPrefs';
import { clearAccentTheme } from './themePrefs';

// All data lives on the device only. No account, no server, nothing shared.
export type Mode = 'self' | 'partner'; // self = own cycle, partner = someone else's mood forecast from what the user enters

export interface Profile {
  id: string;
  name: string;
  mode: Mode;
  irregular: boolean;
  flows: Record<DateStr, Flow>;
  moods: Record<DateStr, MoodLevel>;
  notes: Record<DateStr, string>;
  symptoms: Record<DateStr, DaySymptoms>;
  settings: CycleSettings;
}

interface Data extends StoredData {
  profiles: Profile[];
}
const KEY = DATA_KEY;

export interface NewPerson {
  name: string;
  mode: Mode;
  lastPeriod: DateStr | null;
  cycleLength: number;
  periodLength: number;
  irregular: boolean;
}

interface Ctx {
  ready: boolean;
  onboarded: boolean;
  onboardingVersion: number;
  profiles: Profile[];
  activeId: string;
  // active profile, flattened so screens stay simple
  name: string;
  mode: Mode;
  irregular: boolean;
  flows: Record<DateStr, Flow>;
  moods: Record<DateStr, MoodLevel>;
  notes: Record<DateStr, string>;
  symptoms: Record<DateStr, DaySymptoms>;
  settings: CycleSettings;
  periodStarts: DateStr[];
  periods: PeriodSpan[];
  setFlow: (d: DateStr, f: Flow | null) => void;
  setMood: (d: DateStr, m: MoodLevel | null) => void;
  setNote: (d: DateStr, text: string) => void;
  setSymptom: (d: DateStr, id: SymptomId) => void;
  setDayEnergy: (d: DateStr, energy: EnergyLevel | null) => void;
  setSettings: (s: Partial<CycleSettings>) => void;
  /** Mark selected day as period start (seeds typical length). */
  logPeriodStart: (d: DateStr) => void;
  /** Mark selected day as period end for the open run. */
  logPeriodEnd: (d: DateStr) => void;
  /** Replace a past period's date range. */
  editPeriod: (prevStart: DateStr, start: DateStr, end: DateStr) => void;
  /** Delete a logged period span. */
  removePeriod: (start: DateStr) => void;
  /** Replace bleed days from Flo-style editor (recalculates starts/predictions). */
  replaceFlows: (flows: Record<DateStr, Flow>) => void;
  /** Move last period start without wiping moods/notes (Settings). */
  setLastPeriodDate: (d: DateStr) => void;
  switchProfile: (id: string) => void;
  addProfile: (p: NewPerson) => void;
  removeProfile: (id: string) => void;
  restartProfile: (id: string, p: NewPerson) => void;
  renameProfile: (id: string, name: string) => void;
  finishOnboarding: (p: NewPerson) => void;
  /** Records the pastel intro without replacing moods, cycles, journal, or people. */
  completePastelOnboarding: () => void;
  acceptDisclaimer: () => void;
  wipe: () => void;
}
const StoreCtx = createContext<Ctx>(null as unknown as Ctx);
export const useStore = () => useContext(StoreCtx);

/** A period start = a bleeding day (not spotting) whose previous day has no bleeding logged. */
export function startsFromFlows(flows: Record<DateStr, Flow>): DateStr[] {
  return Object.keys(flows)
    .filter((d) => flows[d] !== 'spotting' && !(flows[addDays(d, -1)] && flows[addDays(d, -1)] !== 'spotting'))
    .sort();
}

const uid = () => Math.random().toString(36).slice(2, 10);

export function makeProfile(p: NewPerson): Profile {
  const flows: Record<DateStr, Flow> = {};
  if (p.lastPeriod) {
    const seeded = logPeriodStartDays(
      {},
      p.lastPeriod,
      { ...DEFAULT_SETTINGS, cycleLength: p.cycleLength, periodLength: p.periodLength },
    );
    Object.assign(flows, seeded);
  }
  return {
    id: uid(),
    name: p.name.trim() || (p.mode === 'self' ? 'Me' : 'Wifey'),
    mode: p.mode,
    irregular: p.irregular,
    flows,
    moods: {},
    notes: {},
    symptoms: {},
    settings: { ...DEFAULT_SETTINGS, cycleLength: p.cycleLength, periodLength: p.periodLength },
  };
}

/** Upgrades data saved by earlier versions, including 1.0.0 single-person saves. */
function loadSaved(raw: unknown): Data {
  return migrate(raw) as Data;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Data>(freshData() as Data);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) setData(loadSaved(JSON.parse(raw)));
      } catch {
        /* corrupt or unavailable storage: start fresh rather than crash */
      }
      setReady(true);
    })();
  }, []);

  const update = useCallback((fn: (d: Data) => Data) => {
    setData((prev) => {
      const next = fn(prev);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo<Ctx>(() => {
    const active = data.profiles.find((p) => p.id === data.activeId) ?? data.profiles[0];
    const patchActive = (fn: (p: Profile) => Profile) =>
      update((d) => {
        const cur = d.profiles.find((x) => x.id === d.activeId) ?? d.profiles[0];
        return { ...d, profiles: d.profiles.map((p) => (p.id === cur?.id ? fn(p) : p)) };
      });
    const flows = active?.flows ?? {};
    return {
      ready,
      onboarded: data.onboarded,
      onboardingVersion: data.onboardingVersion ?? 0,
      profiles: data.profiles,
      activeId: active?.id ?? '',
      name: active?.name ?? '',
      mode: active?.mode ?? 'self',
      irregular: active?.irregular ?? false,
      flows,
      moods: active?.moods ?? {},
      notes: active?.notes ?? {},
      symptoms: active?.symptoms ?? {},
      settings: active?.settings ?? DEFAULT_SETTINGS,
      periodStarts: startsFromFlows(flows),
      periods: periodsFromFlows(flows),
      setFlow: (d, f) => patchActive((p) => { const flows = { ...p.flows }; if (f) flows[d] = f; else delete flows[d]; return { ...p, flows }; }),
      setMood: (d, m) => patchActive((p) => { const moods = { ...p.moods }; if (m) moods[d] = m; else delete moods[d]; return { ...p, moods }; }),
      setNote: (d, text) => patchActive((p) => {
        const notes = { ...(p.notes ?? {}) };
        const trimmed = text.trim();
        if (trimmed) notes[d] = trimmed;
        else delete notes[d];
        return { ...p, notes };
      }),
      setSymptom: (d, id) => patchActive((p) => {
        const symptoms = { ...(p.symptoms ?? {}) };
        symptoms[d] = toggleSymptom(symptoms[d], id);
        return { ...p, symptoms };
      }),
      setDayEnergy: (d, energy) => patchActive((p) => {
        const symptoms = { ...(p.symptoms ?? {}) };
        const next = setEnergy(symptoms[d], energy);
        if (!energy && !Object.values(next.flags).some(Boolean)) delete symptoms[d];
        else symptoms[d] = next;
        return { ...p, symptoms };
      }),
      setSettings: (s) => patchActive((p) => ({ ...p, settings: { ...p.settings, ...s } })),
      logPeriodStart: (d) => patchActive((p) => ({
        ...p,
        flows: logPeriodStartDays(p.flows, d, p.settings),
      })),
      logPeriodEnd: (d) => patchActive((p) => ({
        ...p,
        flows: logPeriodEndOnDay(p.flows, d),
      })),
      replaceFlows: (flows) => patchActive((p) => ({ ...p, flows: { ...flows } })),
      editPeriod: (prevStart, start, end) => patchActive((p) => ({
        ...p,
        flows: setPeriodRange(p.flows, start, end, prevStart),
      })),
      removePeriod: (start) => patchActive((p) => ({
        ...p,
        flows: deletePeriod(p.flows, start),
      })),
      setLastPeriodDate: (d) => patchActive((p) => {
        const starts = startsFromFlows(p.flows);
        const last = starts[starts.length - 1];
        const len = p.settings.periodLength;
        if (last) {
          const spans = periodsFromFlows(p.flows);
          const span = spans.find((x) => x.start === last);
          const end = addDays(d, Math.max(0, (span?.length ?? len) - 1));
          return { ...p, flows: setPeriodRange(p.flows, d, end, last) };
        }
        return { ...p, flows: markPeriodStarted(p.flows, d, len) };
      }),
      switchProfile: (id) => update((d) => ({ ...d, activeId: id })),
      addProfile: (np) => update((d) => { const pr = makeProfile(np); return { ...d, profiles: [...d.profiles, pr], activeId: pr.id }; }),
      removeProfile: (id) => update((d) => {
        if (d.profiles.length <= 1) return d; // always keep one
        const profiles = d.profiles.filter((p) => p.id !== id);
        return { ...d, profiles, activeId: d.activeId === id ? profiles[0].id : d.activeId };
      }),
      restartProfile: (id, np) => update((d) => ({
        ...d,
        profiles: d.profiles.map((p) => (p.id === id ? { ...makeProfile({ ...np, mode: p.mode }), id: p.id } : p)),
      })),
      renameProfile: (id, name) => update((d) => ({ ...d, profiles: d.profiles.map((p) => (p.id === id ? { ...p, name: name.trim() || p.name } : p)) })),
      finishOnboarding: (np) => update((d) => { const pr = makeProfile(np); return { ...d, onboarded: true, onboardingVersion: ONBOARDING_VERSION, profiles: [pr], activeId: pr.id }; }),
      completePastelOnboarding: () => update((d) => markPastelOnboarding(d)),
      acceptDisclaimer: () => update((d) => ({ ...d, disclaimerAccepted: true })),
      wipe: () => {
        clearTipPreference();
        clearReminderPrefs();
        clearAppLock();
        clearPaywallPrefs();
        clearAccentTheme();
        cancelAllMoodAlerts();
        RESET_KEYS.forEach((k) => { if (k !== KEY) AsyncStorage.removeItem(k).catch(() => {}); });
        update(() => freshData() as Data);
      },
    };
  }, [data, ready, update]);

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export { diffDays };
