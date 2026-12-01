import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Penguin from './Penguin';
import { Heart } from './Icons';
import { SpringPress } from '../motion';
import { C, cardShadow, serif } from '../theme';
import { MOODS, type MoodLevel } from '../engine/cycle';
import { MOOD_STYLE, PICKER_ORDER } from '../moodStyle';

export default function MoodPicker({
  visible, current, onCancel, onConfirm,
}: {
  visible: boolean;
  current: MoodLevel | null;
  onCancel: () => void;
  onConfirm: (level: MoodLevel) => void;
}) {
  const [picked, setPicked] = useState<MoodLevel | null>(current);
  const [open, setOpen] = useState(visible);
  if (visible !== open) {
    setOpen(visible);
    if (visible) setPicked(current);
  }
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const cardW = Math.min((width - 52) / 2, 190);
  const art = Math.min(cardW * 0.62, height < 700 ? 72 : 92);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCancel}>
      <View style={[s.page, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12 }]}>
        <Heart color="#C9D4F2" size={22} />
        <Text style={s.h}>How are you feeling?</Text>
        <Text style={s.sub}>Choose the mood that fits you right now.</Text>
        <ScrollView style={{ flex: 1, width: '100%' }} contentContainerStyle={s.grid} showsVerticalScrollIndicator={false}>
          {PICKER_ORDER.map((level) => {
            const mood = MOODS.find((m) => m.level === level)!;
            const look = MOOD_STYLE[level];
            const on = picked === level;
            return (
              <SpringPress
                key={level}
                onPress={() => setPicked(level)}
                accessibilityLabel={mood.name}
                style={[s.card, { width: cardW, backgroundColor: look.bg }, on && { borderColor: look.accent }, cardShadow]}
              >
                <Heart color={look.heart} size={16} />
                <Penguin level={level} size={art} decorated />
                <Text style={[s.name, { color: look.accent }]} numberOfLines={2}>{mood.name}</Text>
                <Text style={s.mark}>{look.mark}</Text>
              </SpringPress>
            );
          })}
        </ScrollView>
        <View style={s.actions}>
          <Pressable style={s.cancel} onPress={onCancel} accessibilityLabel="Cancel">
            <Text style={s.cancelTxt}>Cancel</Text>
          </Pressable>
          <Pressable
            style={[s.confirm, !picked && { opacity: 0.45 }]}
            disabled={!picked}
            onPress={() => picked && onConfirm(picked)}
            accessibilityLabel="Confirm mood"
          >
            <Text style={s.confirmTxt}>Confirm  ✓</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7F8FC', paddingHorizontal: 18, alignItems: 'center' },
  h: { ...serif, fontSize: 32, color: C.ink, textAlign: 'center', marginTop: 8 },
  sub: { color: C.sub, fontSize: 15, textAlign: 'center', marginTop: 6, marginBottom: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, paddingBottom: 8 },
  card: { borderRadius: 22, paddingVertical: 10, paddingHorizontal: 8, alignItems: 'center', borderWidth: 2, borderColor: 'transparent', minHeight: 150 },
  name: { fontWeight: '700', fontSize: 14, textAlign: 'center', marginTop: 2 },
  mark: { fontSize: 14, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 12, width: '100%', marginTop: 8 },
  cancel: { flex: 1, backgroundColor: '#fff', borderRadius: 16, paddingVertical: 16, alignItems: 'center', borderWidth: 1, borderColor: C.line },
  cancelTxt: { color: C.ink, fontWeight: '700', fontSize: 16 },
  confirm: { flex: 1, backgroundColor: C.solid, borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
  confirmTxt: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
