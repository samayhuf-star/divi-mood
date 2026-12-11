import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '../theme';
import {
  ENERGY_LABEL,
  SYMPTOM_IDS,
  SYMPTOM_LABEL,
  type DaySymptoms,
  type EnergyLevel,
  type SymptomId,
} from '../engine/symptoms';

const ENERGIES: EnergyLevel[] = [1, 2, 3, 4, 5];

/** Symptom + energy toggles for a single day. */
export default function SymptomLog({
  log,
  disabled,
  onToggle,
  onEnergy,
}: {
  log?: DaySymptoms;
  disabled?: boolean;
  onToggle: (id: SymptomId) => void;
  onEnergy: (e: EnergyLevel | null) => void;
}) {
  return (
    <View>
      <Text style={s.label}>Symptoms</Text>
      <View style={s.chips}>
        {SYMPTOM_IDS.map((id) => {
          const on = !!log?.flags?.[id];
          return (
            <Pressable
              key={id}
              disabled={disabled}
              accessibilityLabel={`${SYMPTOM_LABEL[id]}${on ? ', selected' : ''}`}
              accessibilityRole="button"
              onPress={() => onToggle(id)}
              style={[s.chip, on && s.chipOn, disabled && s.dim]}
            >
              <Text style={[s.chipTxt, on && { color: '#8E4A5C' }]}>{SYMPTOM_LABEL[id]}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={s.label}>Energy</Text>
      <View style={s.chips}>
        {ENERGIES.map((e) => {
          const on = log?.energy === e;
          return (
            <Pressable
              key={e}
              disabled={disabled}
              accessibilityLabel={`Energy ${ENERGY_LABEL[e]}`}
              onPress={() => onEnergy(on ? null : e)}
              style={[s.chip, on && s.energyOn, disabled && s.dim]}
            >
              <Text style={s.chipTxt}>{ENERGY_LABEL[e]}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  label: { marginTop: 10, marginBottom: 6, color: C.sub, fontSize: 12, fontWeight: '800', letterSpacing: 0.4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderRadius: 14, borderWidth: 1, borderColor: C.line, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: '#fff' },
  chipOn: { backgroundColor: '#FDE8EE', borderColor: '#F2A8BC' },
  energyOn: { backgroundColor: '#E7F0FB', borderColor: '#A8C4F2' },
  chipTxt: { color: C.ink, fontWeight: '700', fontSize: 12 },
  dim: { opacity: 0.4 },
});
