import React, { useEffect, useState } from 'react';
import { Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { C, ESTIMATE, cardShadow, serif } from '../theme';
import { notificationPermission } from '../notifications';

export default function TipsSheet({
  visible, on, onChange, onClose, onSettings,
}: {
  visible: boolean;
  on: boolean;
  onChange: (v: boolean) => void;
  onClose: () => void;
  onSettings: () => void;
}) {
  const [perm, setPerm] = useState<'granted' | 'denied' | 'undetermined'>('undetermined');
  useEffect(() => {
    if (!visible) return;
    notificationPermission().then(setPerm).catch(() => {});
  }, [visible, on]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={s.back} onPress={onClose}>
        <Pressable style={[s.sheet, cardShadow]} onPress={() => {}}>
          <Text style={s.h}>Wellness tips</Text>
          <Text style={s.body}>A local reminder every 2–3 days. {ESTIMATE} Nothing leaves this phone.</Text>
          <View style={s.row}>
            <Text style={s.lbl}>Tips</Text>
            <Pressable onPress={() => onChange(!on)} accessibilityLabel={on ? 'Turn wellness tips off' : 'Turn wellness tips on'} style={[s.pill, on && { backgroundColor: C.solid }]}>
              <Text style={{ fontWeight: '800', color: on ? '#fff' : C.ink }}>{on ? 'On' : 'Off'}</Text>
            </Pressable>
          </View>
          {perm === 'denied' && (
            <Pressable onPress={() => Linking.openSettings().catch(() => {})}>
              <Text style={s.link}>Notifications are off in Settings. Tap to open them.</Text>
            </Pressable>
          )}
          <Pressable onPress={onSettings}><Text style={s.link}>More notification settings</Text></Pressable>
          <Pressable onPress={onClose} style={s.close}><Text style={s.closeTxt}>Done</Text></Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(27,39,68,0.28)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22, paddingBottom: 34 },
  h: { ...serif, fontSize: 28, color: C.ink },
  body: { color: C.sub, marginTop: 8, lineHeight: 20 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  lbl: { color: C.ink, fontWeight: '700', fontSize: 16 },
  pill: { minWidth: 72, borderRadius: 18, paddingVertical: 8, paddingHorizontal: 16, backgroundColor: C.pinkSoft, alignItems: 'center' },
  link: { color: C.pink, fontWeight: '700', marginTop: 14, fontSize: 15 },
  close: { marginTop: 16, backgroundColor: C.cta, borderRadius: 22, paddingVertical: 14, alignItems: 'center' },
  closeTxt: { color: C.ctaText, fontWeight: '800', fontSize: 16 },
});
