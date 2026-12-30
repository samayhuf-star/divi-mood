import React, { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { C, ESTIMATE, cardShadow, serif } from '../theme';
import { notificationPermission, requestNotificationPermission, useReminderPrefs } from '../notifications';
import { recordPushAllowed } from '../pushChoice';
import { initOneSignal } from '../onesignal';

function Toggle({ label, hint, on, onPress }: { label: string; hint?: string; on: boolean; onPress: () => void }) {
  return (
    <View style={s.row}>
      <View style={{ flex: 1, paddingRight: 8 }}>
        <Text style={s.lbl}>{label}</Text>
        {!!hint && <Text style={s.hint}>{hint}</Text>}
      </View>
      <Pressable onPress={onPress} accessibilityLabel={label} accessibilityRole="switch" accessibilityState={{ checked: on }} style={[s.pill, on && { backgroundColor: C.solid }]}>
        <Text style={{ fontWeight: '800', color: on ? '#fff' : C.ink }}>{on ? 'On' : 'Off'}</Text>
      </Pressable>
    </View>
  );
}

function Step({ label, v, min, max, onChange, suffix }: { label: string; v: number; min: number; max: number; onChange: (n: number) => void; suffix?: string }) {
  return (
    <View style={s.row}>
      <Text style={s.lbl}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Pressable style={s.step} onPress={() => onChange(Math.max(min, v - 1))} accessibilityLabel={`Decrease ${label}`}><Text style={s.stepTxt}>−</Text></Pressable>
        <Text style={s.val}>{v}{suffix ?? ''}</Text>
        <Pressable style={s.step} onPress={() => onChange(Math.min(max, v + 1))} accessibilityLabel={`Increase ${label}`}><Text style={s.stepTxt}>+</Text></Pressable>
      </View>
    </View>
  );
}

function TimeStep({
  label, hour, minute, onHour, onMinute,
}: {
  label: string; hour: number; minute: number; onHour: (n: number) => void; onMinute: (n: number) => void;
}) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    <View style={{ marginTop: 4 }}>
      <Text style={s.lbl}>{label}</Text>
      <View style={[s.row, { paddingTop: 4 }]}>
        <Text style={s.hint}>Time {pad(hour)}:{pad(minute)}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable style={s.step} onPress={() => onHour((hour + 23) % 24)} accessibilityLabel={`Earlier hour for ${label}`}><Text style={s.stepTxt}>−h</Text></Pressable>
          <Pressable style={s.step} onPress={() => onHour((hour + 1) % 24)} accessibilityLabel={`Later hour for ${label}`}><Text style={s.stepTxt}>+h</Text></Pressable>
          <Pressable style={s.step} onPress={() => onMinute((minute + 45) % 60)} accessibilityLabel={`Earlier minute for ${label}`}><Text style={s.stepTxt}>−m</Text></Pressable>
          <Pressable style={s.step} onPress={() => onMinute((minute + 15) % 60)} accessibilityLabel={`Later minute for ${label}`}><Text style={s.stepTxt}>+m</Text></Pressable>
        </View>
      </View>
    </View>
  );
}

export default function NotificationsSettings({
  onBack, premium = true, onUnlock,
}: {
  onBack: () => void;
  premium?: boolean;
  onUnlock?: () => void;
}) {
  const [prefs, setPrefs] = useReminderPrefs();
  const [perm, setPerm] = useState<'granted' | 'denied' | 'undetermined' | 'unknown'>('unknown');

  const requirePro = (action: () => void) => {
    if (premium) { action(); return; }
    onUnlock?.();
  };

  React.useEffect(() => {
    notificationPermission().then(setPerm).catch(() => setPerm('unknown'));
  }, []);

  const ensurePermission = async (): Promise<boolean> => {
    if (Platform.OS === 'web') return false;
    const status = await notificationPermission();
    const ok = status === 'granted' || await requestNotificationPermission();
    if (ok) {
      await recordPushAllowed();
      initOneSignal(); // Android connects only from here on; already running on iPhone.
    }
    setPerm(ok ? 'granted' : await notificationPermission());
    return ok;
  };

  const toggle = async (key: keyof typeof prefs, value: boolean) => {
    if (value) {
      const status = await notificationPermission();
      if (status !== 'granted' && Platform.OS !== 'web') {
        Alert.alert(
          'Turn on reminders?',
          'Divi can send gentle local reminders for periods, fertile days, and daily check-ins. Your cycle dates stay on this phone.',
          [
            { text: 'Not now', style: 'cancel' },
            {
              text: 'Allow',
              onPress: async () => {
                const ok = await ensurePermission();
                if (ok) setPrefs({ [key]: true });
              },
            },
          ],
        );
        return;
      }
      await ensurePermission();
    }
    setPrefs({ [key]: value });
  };

  return (
    <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
      <Pressable onPress={onBack} accessibilityLabel="Back to settings" style={{ paddingVertical: 8 }}>
        <Text style={s.back}>‹ Settings</Text>
      </Pressable>
      <Text style={s.h}>Notifications</Text>
      <Text style={s.sub}>
        Helpful reminders (period expected, fertile window, daily mood) stay on this phone — at most a few a day. OneSignal is used for delivery identity; we do not also push the same alerts remotely. {ESTIMATE}
      </Text>
      {perm === 'denied' && (
        <View style={s.warn}>
          <Text style={s.warnTxt}>Notifications are off in system settings. You can turn them on for Divi Mood anytime.</Text>
        </View>
      )}

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>Cycle</Text>
        <Toggle label="Period expected soon" hint={`Default ${prefs.periodExpectedDays} days ahead`} on={prefs.periodExpected} onPress={() => toggle('periodExpected', !prefs.periodExpected)} />
        {prefs.periodExpected && (
          <Step label="Days before period" v={prefs.periodExpectedDays} min={1} max={7} onChange={(n) => setPrefs({ periodExpectedDays: n })} />
        )}
        <Toggle label="Period start day" on={prefs.periodStartDay} onPress={() => toggle('periodStartDay', !prefs.periodStartDay)} />
        <Toggle label="Fertile window heads-up" on={prefs.fertileWindow} onPress={() => toggle('fertileWindow', !prefs.fertileWindow)} />
        <Toggle label="Late period check-in" on={prefs.lateCheckIn} onPress={() => toggle('lateCheckIn', !prefs.lateCheckIn)} />
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>Daily</Text>
        <Toggle label="Daily log reminder" on={prefs.dailyLog} onPress={() => toggle('dailyLog', !prefs.dailyLog)} />
        {prefs.dailyLog && (
          <TimeStep
            label="Log reminder time"
            hour={prefs.dailyLogHour}
            minute={prefs.dailyLogMinute}
            onHour={(n) => requirePro(() => setPrefs({ dailyLogHour: n }))}
            onMinute={(n) => requirePro(() => setPrefs({ dailyLogMinute: n }))}
          />
        )}
        {!premium && prefs.dailyLog && (
          <Text style={s.hint}>Custom reminder times are Divi Plus. The default evening time stays free.</Text>
        )}
        <Toggle
          label="Pill reminder (optional)"
          hint={premium ? undefined : 'Divi Plus'}
          on={prefs.pill}
          onPress={() => requirePro(() => toggle('pill', !prefs.pill))}
        />
        {prefs.pill && premium && (
          <TimeStep
            label="Pill reminder time"
            hour={prefs.pillHour}
            minute={prefs.pillMinute}
            onHour={(n) => setPrefs({ pillHour: n })}
            onMinute={(n) => setPrefs({ pillMinute: n })}
          />
        )}
        <Toggle label="Daily mood note" hint="Around 2 pm" on={prefs.moodAlerts} onPress={() => toggle('moodAlerts', !prefs.moodAlerts)} />
        <Toggle label="Wellness tips" hint="Every 2–3 days" on={prefs.tips} onPress={() => toggle('tips', !prefs.tips)} />
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 18, paddingBottom: 36 },
  back: { color: C.pink, fontWeight: '700', fontSize: 16 },
  h: { ...serif, fontSize: 36, color: C.ink, marginTop: 4 },
  sub: { color: C.sub, marginBottom: 12, lineHeight: 20 },
  card: { backgroundColor: C.card, borderRadius: 22, padding: 16, marginBottom: 12 },
  title: { fontSize: 16, fontWeight: '800', color: C.ink, marginBottom: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  lbl: { color: C.ink, fontWeight: '600', fontSize: 15 },
  hint: { color: C.sub, fontSize: 12, marginTop: 2 },
  pill: { minWidth: 64, borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: C.pinkSoft, alignItems: 'center' },
  step: { minWidth: 34, height: 34, borderRadius: 17, backgroundColor: C.pinkSoft, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  stepTxt: { fontSize: 14, color: C.pink, fontWeight: '800' },
  val: { fontSize: 16, fontWeight: '800', color: C.ink, minWidth: 28, textAlign: 'center' },
  warn: { backgroundColor: '#F8F1E4', borderRadius: 14, padding: 12, marginBottom: 10 },
  warnTxt: { color: '#8A6A3B', fontWeight: '600', fontSize: 13, lineHeight: 18 },
});
