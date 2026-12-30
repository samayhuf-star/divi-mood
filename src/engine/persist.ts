// Local data shape and upgrades. Pure: no React, no AsyncStorage.
// Version 1.0.0 stored either a single-person blob or `{ profiles: [...] }` under wifeymood.v1.

import { DEFAULT_SETTINGS, type CycleSettings } from './cycle';
import { migrateOverlongPeriodFlows } from './periodDays';
import type { DaySymptoms } from './symptoms';
import type { Flow } from '../theme';

export const DATA_KEY = 'wifeymood.v1';
export const TIPS_KEY = 'wifeymood.tips';
export const ALERTS_KEY = 'wifeymood.alerts';
export const REMINDERS_KEY = 'wifeymood.reminders';
export const LOCK_KEY = 'wifeymood.lock';

/** Keys cleared by Reset so the phone returns to a fresh onboarding state. */
export const RESET_KEYS = [DATA_KEY, TIPS_KEY, REMINDERS_KEY, LOCK_KEY, ALERTS_KEY] as const;

export interface StoredProfile {
  id: string;
  name: string;
  mode: 'self' | 'partner';
  irregular: boolean;
  flows: Record<string, string>;
  moods: Record<string, number>;
  notes: Record<string, string>;
  /** Optional per-day symptoms / energy. Missing on older saves. */
  symptoms: Record<string, DaySymptoms>;
  settings: CycleSettings;
}

export interface StoredData {
  onboarded: boolean;
  disclaimerAccepted: boolean;
  /** 2 once the pastel intro has been finished. Missing or 0 means it still needs to show. */
  onboardingVersion: number;
  profiles: StoredProfile[];
  activeId: string;
}

/**
 * Finish setup. A returning user who sees the intro again after an update keeps every
 * saved person; only a new or reset install gets the person built from the answers.
 */
export function completeSetup<T extends { onboarded: boolean; onboardingVersion: number; profiles: { id: string }[]; activeId: string }>(
  data: T,
  person: T['profiles'][number],
  version: number,
): T {
  if (data.onboarded && data.profiles.length > 0) return { ...data, onboardingVersion: version };
  return { ...data, onboarded: true, onboardingVersion: version, profiles: [person], activeId: person.id };
}

export function freshData(): StoredData {
  return { onboarded: false, disclaimerAccepted: false, onboardingVersion: 0, profiles: [], activeId: '' };
}

function versionOf(data: { onboardingVersion?: unknown }): number {
  return typeof data.onboardingVersion === 'number' ? data.onboardingVersion : 0;
}

const uid = () => Math.random().toString(36).slice(2, 10);

function asSymptoms(raw: unknown): Record<string, DaySymptoms> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, DaySymptoms> = {};
  for (const [d, v] of Object.entries(raw as Record<string, any>)) {
    if (!v || typeof v !== 'object') continue;
    const flags = v.flags && typeof v.flags === 'object' ? { ...v.flags } : {};
    const energy = typeof v.energy === 'number' && v.energy >= 1 && v.energy <= 5
      ? (v.energy as DaySymptoms['energy'])
      : undefined;
    out[d] = { flags, ...(energy ? { energy } : {}) };
  }
  return out;
}

function asProfile(raw: any, fallbackMode: 'self' | 'partner'): StoredProfile {
  const mode = raw?.mode === 'partner' ? 'partner' : raw?.mode === 'self' ? 'self' : fallbackMode;
  const settings = { ...DEFAULT_SETTINGS, ...(raw?.settings ?? {}) };
  const flowsRaw = raw?.flows && typeof raw.flows === 'object' ? { ...raw.flows } : {};
  const flows = migrateOverlongPeriodFlows(flowsRaw as Record<string, Flow>, settings);
  return {
    id: typeof raw?.id === 'string' && raw.id ? raw.id : uid(),
    name: typeof raw?.name === 'string' && raw.name.trim() ? raw.name : mode === 'partner' ? 'Wifey' : 'Me',
    mode,
    irregular: !!raw?.irregular,
    flows,
    moods: raw?.moods && typeof raw.moods === 'object' ? { ...raw.moods } : {},
    notes: raw?.notes && typeof raw.notes === 'object' ? { ...raw.notes } : {},
    symptoms: asSymptoms(raw?.symptoms),
    settings,
  };
}

/** Upgrades 1.0.0 single-person saves and passes through later profile saves, including moods, cycle, journal notes, and partner state. */
export function migrate(raw: unknown): StoredData {
  if (!raw || typeof raw !== 'object') return freshData();
  const data = raw as any;
  if (Array.isArray(data.profiles)) {
    const profiles = data.profiles.filter((p: unknown) => p && typeof p === 'object').map((p: any) => asProfile(p, 'self'));
    const activeId = profiles.some((p: StoredProfile) => p.id === data.activeId) ? data.activeId : (profiles[0]?.id ?? '');
    return {
      onboarded: !!data.onboarded && profiles.length > 0,
      disclaimerAccepted: !!data.disclaimerAccepted,
      onboardingVersion: versionOf(data),
      profiles,
      activeId,
    };
  }
  if (data.onboarded) {
    const profile = asProfile(
      {
        name: data.mode === 'partner' ? 'Wifey' : 'Me',
        mode: data.mode,
        irregular: data.irregular,
        flows: data.flows,
        moods: data.moods,
        notes: data.notes,
        settings: data.settings,
      },
      'self',
    );
    return { onboarded: true, disclaimerAccepted: !!data.disclaimerAccepted, onboardingVersion: versionOf(data), profiles: [profile], activeId: profile.id };
  }
  return freshData();
}
