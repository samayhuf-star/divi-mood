import React, { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { HeaderActions } from '../components/HeaderActions';
import MessageIdeas from '../components/MessageIdeas';
import { SpringPress } from '../motion';
import { C, cardShadow, serif } from '../theme';
import { useStore, startsFromFlows } from '../store';
import { cycleInfoFor, todayStr } from '../engine/cycle';
import { makeCode, parseCode } from '../shareCode';
import { shareApp, shareInvite } from '../share';
import { storeName } from '../engine/storeLinks';

export default function Partner({
  tipsOn, onTips, onAdd, slots,
}: {
  tipsOn: boolean;
  onTips: () => void;
  onAdd: () => void;
  slots: number;
}) {
  const { profiles, activeId, switchProfile, removeProfile, addProfile, name, flows, settings, mode } = useStore();
  const [code, setCode] = useState('');
  const [ideas, setIdeas] = useState(false);
  const parsed = parseCode(code);
  const info = cycleInfoFor(todayStr(), startsFromFlows(flows), settings);

  const shareCycle = () => {
    const starts = startsFromFlows(flows);
    const last = starts[starts.length - 1];
    if (!last) { Alert.alert('Nothing to share yet', 'Log a period first.'); return; }
    const made = makeCode({ name, lastPeriod: last, cycleLength: settings.cycleLength, periodLength: settings.periodLength });
    Share.share({ message: `Follow along in Divi Mood. Tap Add a person, then paste this code:\n${made}` }).catch(() => {});
  };

  return (
    <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <MessageIdeas visible={ideas} phase={info?.phase ?? 'follicular'} partner={mode === 'partner'} onClose={() => setIdeas(false)} />
      <View style={s.top}>
        <View style={{ flex: 1 }}>
          <Text style={s.h}>Partner</Text>
          <Text style={s.sub}>Invite someone, or keep a penguin for a person you care about.</Text>
        </View>
        <HeaderActions tipsOn={tipsOn} onTips={onTips} onInvite={() => shareApp()} />
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>Invite friends</Text>
        <Text style={s.small}>Share Divi with a warm note and the {storeName(Platform.OS)} link. Your logs are not included.</Text>
        <SpringPress block onPress={() => shareApp()} accessibilityLabel="Invite friends" style={s.cta}>
          <Text style={s.ctaTxt}>Share Divi Mood</Text>
        </SpringPress>
        <Pressable onPress={() => shareInvite()} style={{ marginTop: 10 }} accessibilityLabel="Share invite card"><Text style={s.link}>Share the invite card</Text></Pressable>
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>People ({profiles.length}{slots < 90 ? ` of ${slots}` : ''})</Text>
        {profiles.map((p) => (
          <View key={p.id} style={s.row}>
            <Pressable onPress={() => switchProfile(p.id)} style={{ flex: 1 }} accessibilityLabel={`Show ${p.name}`}>
              <Text style={s.lbl}>{p.name}{p.id === activeId ? '  · showing' : ''}</Text>
            </Pressable>
            {profiles.length > 1 && (
              <Pressable onPress={() => removeProfile(p.id)} accessibilityLabel={`Remove ${p.name}`}><Text style={s.danger}>Remove</Text></Pressable>
            )}
          </View>
        ))}
        <SpringPress block onPress={onAdd} accessibilityLabel="Add a person" style={s.ghost}>
          <Text style={s.ghostTxt}>Add a person</Text>
        </SpringPress>
        <Text style={s.small}>Extra people are a monthly add-on.</Text>
      </View>

      <View style={[s.card, cardShadow]}>
        <Text style={s.title}>Add from a code</Text>
        <TextInput
          value={code}
          onChangeText={setCode}
          placeholder="Paste a Divi code"
          placeholderTextColor={C.sub}
          autoCapitalize="none"
          autoCorrect={false}
          style={s.input}
        />
        {parsed && (
          <Pressable
            style={s.cta}
            onPress={() => { addProfile(parsed); setCode(''); }}
            accessibilityLabel={`Add ${parsed.name} from code`}
          >
            <Text style={s.ctaTxt}>Add {parsed.name}</Text>
          </Pressable>
        )}
        <Pressable onPress={shareCycle} style={{ marginTop: 12 }} accessibilityLabel="Send cycle code"><Text style={s.link}>Send {name}&apos;s code</Text></Pressable>
        <Text style={s.small}>The code carries the last period date and cycle length only. Nothing is uploaded.</Text>
      </View>

      <Pressable onPress={() => setIdeas(true)} style={[s.card, cardShadow]} accessibilityLabel="Message ideas">
        <Text style={s.title}>Message ideas</Text>
        <Text style={s.small}>Short notes matched to today&apos;s phase. Tap to send one.</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 18, paddingBottom: 28 },
  top: { flexDirection: 'row', alignItems: 'flex-start', paddingTop: 8, gap: 8 },
  h: { ...serif, fontSize: 36, color: C.ink },
  sub: { color: C.sub, marginTop: 4, lineHeight: 20 },
  card: { backgroundColor: '#fff', borderRadius: 22, padding: 16, marginTop: 12 },
  title: { fontWeight: '800', color: C.ink, fontSize: 16 },
  small: { color: C.sub, marginTop: 6, lineHeight: 19, fontSize: 13 },
  cta: { marginTop: 12, backgroundColor: C.cta, borderRadius: 18, paddingVertical: 13, alignItems: 'center' },
  ctaTxt: { color: C.ctaText, fontWeight: '800', fontSize: 16 },
  ghost: { marginTop: 8, borderRadius: 18, paddingVertical: 12, alignItems: 'center', borderWidth: 1.5, borderColor: C.pinkSoft },
  ghostTxt: { color: C.pink, fontWeight: '800' },
  link: { color: C.pink, fontWeight: '700', fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  lbl: { color: C.ink, fontWeight: '700', fontSize: 15 },
  danger: { color: C.danger, fontWeight: '700' },
  input: { marginTop: 10, backgroundColor: '#F7F8FC', borderRadius: 14, padding: 12, color: C.ink },
});
