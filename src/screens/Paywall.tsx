import React, { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import type { PurchasesPackage } from 'react-native-purchases';
import Penguin from '../components/Penguin';
import { C, cardShadow, serif } from '../theme';
import { buyPackage, loadPackages, restorePurchases, showPaywall } from '../purchases';
import { PAYWALL_CLOSE_DELAY_MS } from '../engine/freeWindow';

/** Existing trial line, plus the store's auto-renewing subscription disclosure (Apple on iOS, Google Play on Android). */
export const SUBSCRIPTION_DISCLOSURE_ANDROID = '7-day free trial on each plan. Payment is charged to your Google Play account at confirmation of purchase, after the free trial ends. The subscription renews automatically unless you cancel before the end of the current period. You can manage or cancel any time in Google Play > Payments & subscriptions.';
export const SUBSCRIPTION_DISCLOSURE = '7-day free trial on each plan. Cancel any time in the App Store. Payment is charged to your Apple ID account at confirmation of purchase. The subscription renews automatically unless you cancel at least 24 hours before the end of the current period. Your account is charged for renewal within 24 hours before the period ends. You can manage or cancel in your App Store account settings.';

const BENEFITS = [
  'The cycle estimate meter',
  'A 7-day look at your moods, with gentle tips',
  'Partner mode, to share how today feels',
];

function bestValue(pkg: PurchasesPackage): boolean {
  const id = `${pkg.identifier} ${String(pkg.packageType)}`.toLowerCase();
  return id.includes('annual') || id.includes('year');
}

export default function Paywall({
  visible, onClose, onChanged, hard = false, inline = false,
}: {
  visible: boolean;
  onClose: () => void;
  onChanged: () => void | Promise<void>;
  /** No close button and no back bypass. */
  hard?: boolean;
  /** Render as a full screen in place instead of a modal (the post-onboarding gate). */
  inline?: boolean;
}) {
  const [canClose, setCanClose] = useState(false);
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => setCanClose(true), PAYWALL_CLOSE_DELAY_MS);
    return () => clearTimeout(t);
  }, [visible]);
  const [packages, setPackages] = useState<PurchasesPackage[]>([]);
  const [unavailable, setUnavailable] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [seen, setSeen] = useState(false);
  const [query, setQuery] = useState(0);
  const { height } = useWindowDimensions();
  const peng = height < 700 ? 108 : 148;

  if (visible && !seen) {
    setSeen(true);
    setQuery((q) => q + 1);
    setLoading(true);
    setNote('');
    setPackages([]);
    setUnavailable(false);
  } else if (!visible && seen) {
    setSeen(false);
    setCanClose(false);
  }

  useEffect(() => {
    if (!visible || query === 0) return;
    let alive = true;
    loadPackages({ lifetime: false }).then((r) => {
      if (!alive) return;
      const list = [...r.packages].sort((a, b) => Number(bestValue(b)) - Number(bestValue(a)));
      setPackages(list);
      setUnavailable(r.unavailable);
      setLoading(false);
    }).catch(() => { if (alive) { setUnavailable(true); setLoading(false); } });
    return () => { alive = false; };
  }, [visible, query]);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!hard && canClose) onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, hard, canClose, onClose]);

  const buy = async (pkg: PurchasesPackage) => {
    setBusy(true);
    const ok = await buyPackage(pkg);
    setBusy(false);
    if (ok) { await onChanged(); if (!hard && !inline) onClose(); }
    else setNote('The store did not finish that purchase. You can try again, or restore.');
  };

  const restore = async () => {
    setBusy(true);
    const ok = await restorePurchases();
    setBusy(false);
    if (ok) { await onChanged(); if (!hard && !inline) onClose(); }
    else setNote('No active purchase was found to restore.');
  };

  const fallback = async () => {
    setBusy(true);
    const ok = await showPaywall();
    setBusy(false);
    if (ok) { await onChanged(); if (!hard && !inline) onClose(); }
    else setNote('Plans are unavailable right now. Check your connection and try again.');
  };

  const body = (
    <LinearGradient colors={['#E4EEF8', '#F4F7FB', '#F6F1FA']} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        {/* In the layout flow (not absolute) so it sits below the status bar and stays tappable. */}
        <View style={s.topRow}>
          {!hard && canClose && (
            <Pressable onPress={onClose} hitSlop={14} style={s.x} accessibilityRole="button" accessibilityLabel="Close paywall"><Text style={s.xTxt}>✕</Text></Pressable>
          )}
        </View>
        <ScrollView contentContainerStyle={s.scroll} bounces={false} showsVerticalScrollIndicator={false}>
          <Penguin level={5} size={peng} />
          <Text style={s.h}>Divi Plus</Text>
          <Text style={s.sub}>Your gentle place for moods and cycles. Notes stay on this phone.</Text>
          <View style={[s.card, cardShadow]}>
            {BENEFITS.map((line) => (
              <Text key={line} style={s.item}>·  {line}</Text>
            ))}
            <Text style={s.fine}>{Platform.OS === 'android' ? SUBSCRIPTION_DISCLOSURE_ANDROID : SUBSCRIPTION_DISCLOSURE}</Text>
          </View>

          {loading && <ActivityIndicator color={C.pink} style={{ marginTop: 18 }} />}
          {!loading && packages.map((pkg) => {
            const highlight = bestValue(pkg);
            return (
              <Pressable
                key={`${pkg.identifier}:${pkg.product.identifier}`}
                disabled={busy}
                onPress={() => buy(pkg)}
                style={[s.plan, cardShadow, highlight && s.planOn]}
                accessibilityLabel={`Start ${pkg.product.title}`}
              >
                <View style={{ flex: 1 }}>
                  {highlight && <Text style={s.badge}>Best value · 7-day free trial</Text>}
                  <Text style={s.planTitle} numberOfLines={2}>{pkg.product.title}</Text>
                  <Text style={s.planSub} numberOfLines={2}>{pkg.product.description}</Text>
                </View>
                <Text style={s.price}>{pkg.product.priceString}</Text>
              </Pressable>
            );
          })}
          {!loading && unavailable && (
            <View style={[s.card, { backgroundColor: '#F8F1E4' }]}>
              <Text style={s.item}>Divi Plus is unavailable right now. You can restore a purchase you already made, or try again when you are online.</Text>
              <Pressable onPress={fallback} disabled={busy} style={s.soft}><Text style={s.softTxt}>Try subscription options</Text></Pressable>
            </View>
          )}
          {!!note && <Text style={s.note}>{note}</Text>}

          <Pressable onPress={restore} disabled={busy} accessibilityLabel="Restore Purchases" style={s.restore}>
            <Text style={s.restoreTxt}>Restore Purchases</Text>
          </Pressable>
          <Pressable onPress={() => Linking.openURL('https://klenzer.online/divi-mood/terms')} accessibilityLabel="Terms of Use"><Text style={s.link}>Terms of Use</Text></Pressable>
          <Pressable onPress={() => Linking.openURL('https://klenzer.online/divi-mood/privacy')} accessibilityLabel="Privacy Policy"><Text style={s.link}>Privacy Policy</Text></Pressable>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );

  if (hard || inline) return visible ? body : null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      {body}
    </Modal>
  );
}

const s = StyleSheet.create({
  topRow: { height: 44, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 16 },
  x: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.75)' },
  xTxt: { color: C.sub, fontSize: 15, fontWeight: '700' },
  scroll: { paddingHorizontal: 22, paddingTop: 12, paddingBottom: 28, alignItems: 'center' },
  h: { ...serif, fontSize: 36, color: C.ink, marginTop: 4 },
  sub: { color: C.sub, textAlign: 'center', marginTop: 6, lineHeight: 20, paddingHorizontal: 8 },
  card: { alignSelf: 'stretch', backgroundColor: '#fff', borderRadius: 22, padding: 16, marginTop: 16 },
  item: { color: C.ink, fontSize: 15, lineHeight: 22 },
  fine: { color: C.sub, fontSize: 12, marginTop: 12, lineHeight: 17 },
  plan: { alignSelf: 'stretch', marginTop: 10, backgroundColor: '#fff', borderRadius: 20, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderColor: 'transparent' },
  planOn: { borderColor: '#8EAAE8', backgroundColor: '#F4F7FF' },
  badge: { color: C.pink, fontSize: 11, fontWeight: '800', letterSpacing: 0.3, marginBottom: 4 },
  planTitle: { color: C.ink, fontWeight: '800', fontSize: 16 },
  planSub: { color: C.sub, fontSize: 12, marginTop: 2 },
  price: { color: C.ink, fontWeight: '800', fontSize: 16 },
  note: { color: '#8E4A5C', marginTop: 12, textAlign: 'center' },
  restore: { marginTop: 18, alignSelf: 'stretch', backgroundColor: C.solid, borderRadius: 24, paddingVertical: 15, alignItems: 'center' },
  restoreTxt: { color: '#fff', fontWeight: '800', fontSize: 16 },
  link: { color: C.pink, fontWeight: '700', fontSize: 15, marginTop: 12 },
  soft: { marginTop: 12, backgroundColor: C.cta, borderRadius: 16, paddingVertical: 12, alignItems: 'center' },
  softTxt: { color: C.ctaText, fontWeight: '800' },
});
