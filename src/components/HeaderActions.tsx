import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { BellIcon, PeopleIcon } from './Icons';
import { C } from '../theme';

export function HeaderActions({ tipsOn, onTips, onInvite }: { tipsOn: boolean; onTips: () => void; onInvite: () => void }) {
  return (
    <View style={s.row}>
      <Pressable onPress={onTips} accessibilityLabel="Wellness tips" hitSlop={8} style={s.btn}>
        <BellIcon color={C.ink} />
        {tipsOn && <View style={s.dot} />}
      </Pressable>
      <Pressable onPress={onInvite} accessibilityLabel="Invite friends" hitSlop={8} style={s.btn}>
        <PeopleIcon color={C.ink} />
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  btn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 7, right: 6, width: 7, height: 7, borderRadius: 4, backgroundColor: '#F2A8BC', borderWidth: 1.5, borderColor: '#F4F7FB' },
});

