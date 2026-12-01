import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Penguin from './Penguin';
import { C } from '../theme';
import { PRIVACY_POLICY_URL, TERMS_URL } from '../legal';
import { purchaseLabel, renewalDisclosure, type PlanId, type PlanView } from '../pricing';
import { fallbackPaywallPlans, loadPaywallPlans, purchaseOffer, restorePurchases, type PaywallCatalog } from '../purchases';

const FEATURES = ['7-day mood forecast', 'A short tip for each day', 'Mood insights by cycle phase'];

export default function Paywall({ onClose, onPurchased }: { onClose: () => void; onPurchased: () => void }) {
  const [catalog, setCatalog] = useState<PaywallCatalog>(() => fallbackPaywallPlans());
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<PlanId>('yearly');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadPaywallPlans().then((next) => {
      if (cancelled) return;
      setCatalog(next);
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  const rows = catalog.rows;
  const store = catalog.store;
  const row = rows.find((r) => r.plan.id === selected) ?? null;
  const plan: PlanView | null = row?.plan ?? null;
  const canBuy = !loading && !busy && store === 'ready' && !!row?.pkg;

  const buy = async () => {
    if (!row?.pkg || !canBuy) return;
    setBusy(true);
    setMessage(null);
    const result = await purchaseOffer(row.pkg);
    setBusy(false);
    if (result === 'purchased') onPurchased();
    else if (result === 'failed') setMessage('Purchase could not be completed. Please try again.');
  };

  const restore = async () => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    const ok = await restorePurchases();
    setBusy(false);
    if (ok) onPurchased();
    else setMessage('No Divi Plus purchase was found to restore.');
  };

  const open = (url: string) => { Linking.openURL(url).catch(() => {}); };

  const buttonLabel = loading
    ? 'Loading prices…'
    : store !== 'ready'
      ? 'Purchases unavailable'
      : !row?.pkg
        ? 'Not available in the store'
        : plan
          ? purchaseLabel(plan)
          : 'Continue';

  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <SafeAreaView style={s.safe}>
        <View style={s.top}>
          <Pressable onPress={onClose} hitSlop={8} style={s.close} accessibilityRole="button" accessibilityLabel="Close">
            <Text style={s.closeTxt}>✕</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={s.scroll}>
          <Penguin level={5} size={120} />
          <Text style={s.h1}>Divi Plus</Text>
          <Text style={s.sub}>A 7-day mood forecast and simple tips. For general wellness tracking, not a medical device or birth control.</Text>
          {FEATURES.map((feature) => (
            <Text key={feature} style={s.feature}>✓  {feature}</Text>
          ))}

          <View style={s.plans}>
            {rows.map(({ plan: item }) => {
              const on = item.id === selected;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => { setSelected(item.id); setMessage(null); }}
                  style={[s.plan, on && s.planOn]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${item.title}, ${item.priceString}${item.per}, ${item.detail}`}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={s.planTitle}>{item.title}{item.id === 'yearly' ? '  ·  Best value' : ''}</Text>
                    <Text style={s.planDetail}>{item.detail}</Text>
                  </View>
                  <Text style={s.planPrice}>{item.priceString}{item.per}</Text>
                </Pressable>
              );
            })}
            {loading && rows.length === 0 && <ActivityIndicator color={C.pink} style={{ marginVertical: 16 }} />}
          </View>

          {plan && <Text style={s.legal}>{renewalDisclosure(plan)}</Text>}
          {store === 'ready' && plan?.usingFallback && (
            <Text style={s.hint}>This plan is not in the store yet. The price shown is the standard USD price.</Text>
          )}
          {store !== 'ready' && !loading && (
            <Text style={s.hint}>Prices shown are the standard USD prices. Purchases are unavailable until the store loads.</Text>
          )}
          {!!message && <Text style={s.err}>{message}</Text>}

          <Pressable onPress={buy} disabled={!canBuy} style={[s.btn, !canBuy && s.btnOff]} accessibilityRole="button" accessibilityState={{ disabled: !canBuy }}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>{buttonLabel}</Text>}
          </Pressable>
          <Pressable onPress={restore} disabled={busy} style={s.restore} accessibilityRole="button" accessibilityLabel="Restore Purchases">
            <Text style={s.link}>Restore Purchases</Text>
          </Pressable>
          <Pressable onPress={onClose} style={s.dismiss} accessibilityRole="button" accessibilityLabel="Continue with free version">
            <Text style={s.dismissTxt}>Continue with free version</Text>
          </Pressable>

          <View style={s.links}>
            <Pressable onPress={() => open(PRIVACY_POLICY_URL)} accessibilityRole="link" accessibilityLabel="Privacy Policy">
              <Text style={s.link}>Privacy Policy</Text>
            </Pressable>
            <Text style={s.dot}>·</Text>
            <Pressable onPress={() => open(TERMS_URL)} accessibilityRole="link" accessibilityLabel="Terms of Use">
              <Text style={s.link}>Terms of Use</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  top: { alignItems: 'flex-end', paddingHorizontal: 12, paddingTop: 4 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  closeTxt: { fontSize: 20, color: C.ink, fontWeight: '700' },
  scroll: { paddingHorizontal: 22, paddingBottom: 28, alignItems: 'center' },
  h1: { fontSize: 30, fontWeight: '900', color: C.ink, marginTop: 4 },
  sub: { fontSize: 15, color: C.sub, textAlign: 'center', lineHeight: 21, marginTop: 6, marginBottom: 8 },
  feature: { alignSelf: 'stretch', color: C.ink, fontWeight: '700', fontSize: 15, paddingVertical: 3 },
  plans: { alignSelf: 'stretch', marginTop: 12 },
  plan: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 18, borderWidth: 3, borderColor: 'transparent', padding: 14, marginBottom: 8 },
  planOn: { borderColor: C.pink },
  planTitle: { color: C.ink, fontWeight: '800', fontSize: 16 },
  planDetail: { color: C.sub, fontSize: 13, marginTop: 2 },
  planPrice: { color: C.ink, fontWeight: '900', fontSize: 16, marginLeft: 10 },
  legal: { alignSelf: 'stretch', color: C.sub, fontSize: 12, lineHeight: 17, marginTop: 8 },
  hint: { alignSelf: 'stretch', color: C.sub, fontSize: 12, lineHeight: 17, marginTop: 6 },
  err: { alignSelf: 'stretch', color: '#D6453A', fontSize: 13, fontWeight: '700', marginTop: 8, textAlign: 'center' },
  btn: { alignSelf: 'stretch', backgroundColor: C.pink, borderRadius: 28, paddingVertical: 16, alignItems: 'center', marginTop: 14, minHeight: 54, justifyContent: 'center' },
  btnOff: { opacity: 0.45 },
  btnTxt: { color: '#fff', fontSize: 17, fontWeight: '800', textAlign: 'center' },
  restore: { paddingVertical: 12 },
  dismiss: { paddingVertical: 6, paddingHorizontal: 12 },
  dismissTxt: { color: C.sub, fontWeight: '800', fontSize: 15 },
  links: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  link: { color: C.pink, fontWeight: '700', fontSize: 15 },
  dot: { color: C.sub },
});
