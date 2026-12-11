/** Per-day symptom / wellness log. Stored locally on the profile. */

export const SYMPTOM_IDS = ['cramps', 'headache', 'bloating', 'acne'] as const;
export type SymptomId = (typeof SYMPTOM_IDS)[number];

export const SYMPTOM_LABEL: Record<SymptomId, string> = {
  cramps: 'Cramps',
  headache: 'Headache',
  bloating: 'Bloating',
  acne: 'Acne',
};

export type EnergyLevel = 1 | 2 | 3 | 4 | 5;

export const ENERGY_LABEL: Record<EnergyLevel, string> = {
  1: 'Very low',
  2: 'Low',
  3: 'Okay',
  4: 'Good',
  5: 'High',
};

export interface DaySymptoms {
  /** Toggled physical symptoms for the day. */
  flags: Partial<Record<SymptomId, boolean>>;
  energy?: EnergyLevel;
}

export function emptySymptoms(): DaySymptoms {
  return { flags: {} };
}

export function toggleSymptom(log: DaySymptoms | undefined, id: SymptomId): DaySymptoms {
  const flags = { ...(log?.flags ?? {}) };
  if (flags[id]) delete flags[id];
  else flags[id] = true;
  return { flags, energy: log?.energy };
}

export function setEnergy(log: DaySymptoms | undefined, energy: EnergyLevel | null): DaySymptoms {
  const next: DaySymptoms = { flags: { ...(log?.flags ?? {}) } };
  if (energy) next.energy = energy;
  return next;
}

export function hasSymptomData(log: DaySymptoms | undefined): boolean {
  if (!log) return false;
  if (log.energy) return true;
  return Object.values(log.flags).some(Boolean);
}
