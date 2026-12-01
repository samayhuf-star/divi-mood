import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { PurchasesPackage } from 'react-native-purchases';
import Penguin from '../components/Penguin';
import { C, ESTIMATE, cardShadow, serif } from '../theme';
import { buyPackage, loadPackages, restorePurchases, showPaywall } from '../purchases';

export default function Paywall({
  visible, onClose, onChanged,
}: {
  visible: boolean;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [packages, setPackages] = useState<PurchasesPackage[]>([]);
  const [unavailable, setUnavailable] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [seen, setSeen] = useState(false);
  const [query, setQuery] = useState(0);
  if (visible && !seen) {
    setSeen(true);
    setQuery((q) => q + 1);
    setLoading(true);
    setNote('');
    setPackages([]);
    setUnavailable(false);
  } else if (!visible && seen) {
    setSeen(false);
  }

  useEffect(() => {
    if (!visible || query === 0) return;
    let alive = true;
    loadPackages().then((r) => {
      if (!alive) return;
      setPackages(r.packages);
      setUnavailable(r.unavailable);
      setLoading(false);
    }).catch(() => { if (alive) { setUnavailable(true); setLoading(false); } });
    return () => { alive = false; };
  }, [visible, query]);

  const buy = async (pkg: PurchasesPackage) => {
    setBusy(true);
    const ok = await buyPackage(pkg);
    setBusy(false);
    if (ok) { onChanged(); onClose(); }
    else setNote('The store did not finish that purchase. You can try again, or restore.');
  };

  const restore = async () => {
    setBusy(true);
    const ok = await restorePurchases();
    setBusy(false);
    if (ok) { onChanged(); onClose(); }
    else setNote('No active purchase was found to restore.');
  };

  const fallback = async () => {
    setBusy(true);
    const ok = await showPaywall();
    setBusy(false);
    if (ok) { onChanged(); onClose(); }
    else setNote('Plans are unavailable right now. Check your connection and try again.');
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <ScrollView contentContainerStyle={s.scroll} bounces={false}>
        <Penguin level={5} size={150} />
        <Text style={s.h}>Divi Plus</Text>
        <Text style={s.sub}>A quieter look at the week ahead. {ESTIMATE}</Text>
        <View style={[s.card, cardShadow]}>
          {['7-day mood notes', 'Calendar estimate meter', 'Phase patterns from what you log'].map((line) => (
            <Text key={line} style={s.item}>·  {line}</Text>
          ))}
          <Text style={s.fine}>7-day free trial on each plan. Cancel any time in the App Store.</Text>
        </View>

        {loading && <ActivityIndicator color={C.pink} style={{ marginTop: 18 }} />}
        {!loading && packages.map((pkg) => (
          <Pressable key={`${pkg.identifier}:${pkg.product.identifier}`} disabled={busy} onPress={() => buy(pkg)} style={[s.plan, cardShadow]} accessibilityLabel={`Buy ${pkg.product.title}`}>
            <View style={{ flex: 1 }}>
              <Text style={s.planTitle} numberOfLines={2}>{pkg.product.title}</Text>
              <Text style={s.planSub} numberOfLines={2}>{pkg.product.description}</Text>
            </View>
            <Text style={s.price}>{pkg.product.priceString}</Text>
          </Pressable>
        ))}
        {!loading && unavailable && (
          <View style={[s.card, { backgroundColor: '#F8F1E4' }]}>
            <Text style={s.item}>Divi Plus is unavailable right now. You can restore a purchase you already made, or try again when you are online.</Text>
            <Pressable onPress={fallback} disabled={busy} style={s.soft}><Text style={s.softTxt}>Try subscription options</Text></Pressable>
          </View>
        )}
        {!!note && <Text style={s.note}>{note}</Text>}

        <Pressable onPress={restore} disabled={busy} accessibilityLabel="Restore purchases" style={{ marginTop: 16 }}>
          <Text style={s.link}>Restore purchases</Text>
        </Pressable>
        <Pressable onPress={() => Linking.openURL('https://klenzer.online/divi-mood/terms')}><Text style={s.link}>Terms of use</Text></Pressable>
        <Pressable onPress={() => Linking.openURL('https://klenzer.online/divi-mood/privacy')}><Text style={s.link}>Privacy policy</Text></Pressable>
        <Pressable onPress={onClose} style={s.close} accessibilityLabel="Close paywall"><Text style={s.closeTxt}>Not now</Text></Pressable>
      </ScrollView>
    </Modal>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 22, paddingTop: 54, paddingBottom: 36, alignItems: 'center', backgroundColor: '#EAF1FB' },
  h: { ...serif, fontSize: 36, color: C.ink, marginTop: 8 },
  sub: { color: C.sub, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  card: { alignSelf: 'stretch', backgroundColor: '#fff', borderRadius: 22, padding: 16, marginTop: 16 },
  item: { color: C.ink, fontSize: 15, lineHeight: 22 },
  fine: { color: C.sub, fontSize: 12, marginTop: 10, lineHeight: 17 },
  plan: { alignSelf: 'stretch', marginTop: 10, backgroundColor: '#fff', borderRadius: 18, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  planTitle: { color: C.ink, fontWeight: '800', fontSize: 16 },
  planSub: { color: C.sub, fontSize: 12, marginTop: 2 },
  price: { color: C.pink, fontWeight: '800', fontSize: 16 },
  note: { color: '#8E4A5C', marginTop: 12, textAlign: 'center' },
  link: { color: C.pink, fontWeight: '700', fontSize: 15, marginTop: 10 },
  soft: { marginTop: 12, backgroundColor: C.cta, borderRadius: 16, paddingVertical: 12, alignItems: 'center' },
  softTxt: { color: C.ctaText, fontWeight: '800' },
  close: { marginTop: 16, paddingVertical: 8 },
  closeTxt: { color: C.sub, fontWeight: '700' },
});
