import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C, serif } from '../theme';
import {
  canUseBiometrics,
  getLockSettings,
  unlockWithBiometrics,
  verifyPin,
} from '../appLock';

/** Full-screen PIN / Face ID gate. */
export default function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [bio, setBio] = useState(false);
  const settings = getLockSettings();

  useEffect(() => {
    let alive = true;
    (async () => {
      const ok = settings.biometrics && await canUseBiometrics();
      if (!alive) return;
      setBio(ok);
      if (ok) {
        const unlocked = await unlockWithBiometrics();
        if (unlocked) onUnlock();
      }
    })();
    return () => { alive = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const tryPin = async () => {
    if (await verifyPin(pin)) {
      setError('');
      setPin('');
      onUnlock();
      return;
    }
    setError('That PIN did not match.');
    setPin('');
  };

  return (
    <LinearGradient colors={['#E7F0FA', '#F6F1FA']} style={s.wrap}>
      <Text style={s.h} accessibilityRole="header">Divi Mood</Text>
      <Text style={s.sub}>Enter your PIN to open the app.</Text>
      <TextInput
        value={pin}
        onChangeText={(t) => setPin(t.replace(/\D/g, '').slice(0, 8))}
        keyboardType="number-pad"
        secureTextEntry
        maxLength={8}
        placeholder="PIN"
        placeholderTextColor={C.sub}
        style={s.input}
        accessibilityLabel="App lock PIN"
        onSubmitEditing={tryPin}
      />
      {!!error && <Text style={s.err}>{error}</Text>}
      <Pressable onPress={tryPin} style={s.cta} accessibilityLabel="Unlock">
        <Text style={s.ctaTxt}>Unlock</Text>
      </Pressable>
      {bio && (
        <Pressable
          onPress={async () => { if (await unlockWithBiometrics()) onUnlock(); }}
          style={s.link}
          accessibilityLabel="Unlock with Face ID"
        >
          <Text style={s.linkTxt}>Use Face ID / Touch ID</Text>
        </Pressable>
      )}
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  h: { ...serif, fontSize: 36, color: C.ink },
  sub: { color: C.sub, marginTop: 8, marginBottom: 18, textAlign: 'center' },
  input: { width: '100%', maxWidth: 280, backgroundColor: '#fff', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, fontSize: 22, letterSpacing: 8, textAlign: 'center', color: C.ink },
  err: { color: C.danger, marginTop: 10, fontWeight: '700' },
  cta: { marginTop: 16, backgroundColor: C.solid, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 36 },
  ctaTxt: { color: '#fff', fontWeight: '800', fontSize: 16 },
  link: { marginTop: 16, padding: 8 },
  linkTxt: { color: C.pink, fontWeight: '700' },
});
