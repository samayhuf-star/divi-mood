import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Penguin from '../components/Penguin';
import { C, cardShadow, serif } from '../theme';
import {
  PRODUCT_ANNUAL,
  PRODUCT_LIFETIME,
  PRODUCT_MONTHLY,
  PRODUCT_WEEKLY,
  SUGGESTED_PRICES,
  buyProduct,
  loadPackages,
  restorePurchases,
  type StoreProduct,
} from '../purchases';
import {
  trackPaywallDismissed,
  trackPaywallShown,
  trackPurchaseCompleted,
  trackPurchaseRestored,
  trackPurchaseStarted,
  type PaywallPlacement,
} from '../analytics';
import { PAYWALL_CLOSE_LABEL, PAYWALL_CLOSE_MIN_TOUCH_PT } from '../engine/paywallClose';

/** Apple-required auto-renewing subscription disclosure (subscriptions only). */
export const SUBSCRIPTION_DISCLOSURE =
  'Subscriptions include a 7-day free trial when offered in your region. Cancel any time in the App Store. Payment is charged to your Apple ID at confirmation. Purchase renews automatically unless you cancel at least 24 hours before the period ends. Renewal may be charged within 24 hours prior to period end. Lifetime is a one-time purchase and does not renew. Manage subscriptions in App Store account settings.';

const BENEFITS = [
  'Advanced insights and estimate meter',
  'Full predictions history and averages',
  'Custom reminder times and pill nudges',
  'Accent themes and CSV export',
  'Up to five people',
];

const FALLBACK: StoreProduct[] = [
  {
    id: PRODUCT_ANNUAL,
    title: 'Divi Mood Pro Annual',
    description: 'Best value · 7-day free trial',
    displayPrice: SUGGESTED_PRICES[PRODUCT_ANNUAL].display,
    annual: true,
    lifetime: false,
  },
  {
    id: PRODUCT_MONTHLY,
    title: 'Divi Mood Pro Monthly',
    description: '7-day free trial, then monthly',
    displayPrice: SUGGESTED_PRICES[PRODUCT_MONTHLY].display,
    annual: false,
    lifetime: false,
  },
  {
    id: PRODUCT_WEEKLY,
    title: 'Divi Mood Pro Weekly',
    description: '7-day free trial, then weekly',
    displayPrice: SUGGESTED_PRICES[PRODUCT_WEEKLY].display,
    annual: false,
    lifetime: false,
  },
  {
    id: PRODUCT_LIFETIME,
    title: 'Divi Mood Pro Lifetime',
    description: 'Pay once, keep Pro forever',
    displayPrice: SUGGESTED_PRICES[PRODUCT_LIFETIME].display,
    annual: false,
    lifetime: true,
  },
];

export default function Paywall({
  visible, onClose, onChanged, placement = 'unknown', asScreen = false,
}: {
  visible: boolean;
  onClose: () => void;
  onChanged: () => void | Promise<void>;
  placement?: PaywallPlacement;
  asScreen?: boolean;
}) {
  const [packages, setPackages] = useState<StoreProduct[]>([]);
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
  }

  useEffect(() => {
    if (!visible || query === 0) return;
    trackPaywallShown(placement);
    let alive = true;
    loadPackages().then((r) => {
      if (!alive) return;
      setPackages(r.packages.length ? r.packages : FALLBACK);
      setUnavailable(r.unavailable && r.packages.length === 0);
      setLoading(false);
    }).catch(() => {
      if (!alive) return;
      setPackages(FALLBACK);
      setUnavailable(true);
      setLoading(false);
    });
    return () => { alive = false; };
  }, [visible, query, placement]);

  const dismiss = () => {
    trackPaywallDismissed(placement);
    onClose();
  };

  const buy = async (pkg: StoreProduct) => {
    setBusy(true);
    trackPurchaseStarted(pkg.id);
    const ok = await buyProduct(pkg.id);
    setBusy(false);
    if (ok) {
      trackPurchaseCompleted(pkg.id);
      await onChanged();
      onClose();
    } else {
      setNote('The store did not finish that purchase. You can try again, or restore.');
    }
  };

  const restore = async () => {
    setBusy(true);
    const ok = await restorePurchases();
    setBusy(false);
    if (ok) {
      trackPurchaseRestored();
      await onChanged();
      onClose();
    } else {
      setNote('No active purchase was found to restore.');
    }
  };

  const body = (
    <LinearGradient colors={['#E4EEF8', '#F4F7FB', '#F6F1FA']} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <View style={s.header}>
          <Pressable
            onPress={dismiss}
            accessibilityRole="button"
            accessibilityLabel={PAYWALL_CLOSE_LABEL}
            hitSlop={12}
            style={s.closeX}
          >
            <Text style={s.closeXGlyph}>×</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={s.scroll} bounces={false} showsVerticalScrollIndicator={false}>
          <Penguin level={5} size={peng} />
          <Text style={s.h}>Divi Mood Pro</Text>
          <Text style={s.sub}>Unlock deeper insights. Period logging and manual dates stay free.</Text>
          <View style={[s.card, cardShadow]}>
            {BENEFITS.map((line) => (
              <Text key={line} style={s.item}>·  {line}</Text>
            ))}
            <Text style={s.fine}>{SUBSCRIPTION_DISCLOSURE}</Text>
          </View>

          {loading && <ActivityIndicator color={C.pink} style={{ marginTop: 18 }} />}
          {!loading && packages.map((pkg) => (
            <Pressable
              key={pkg.id}
              disabled={busy}
              onPress={() => buy(pkg)}
              style={[s.plan, cardShadow, pkg.annual && s.planOn]}
              accessibilityLabel={`Start ${pkg.title}`}
            >
              <View style={{ flex: 1 }}>
                {pkg.annual && <Text style={s.badge}>Best value · 7-day free trial</Text>}
                {pkg.lifetime && <Text style={s.badge}>One-time purchase</Text>}
                {!pkg.annual && !pkg.lifetime && <Text style={s.badge}>7-day free trial</Text>}
                <Text style={s.planTitle} numberOfLines={2}>{pkg.title}</Text>
                <Text style={s.planSub} numberOfLines={2}>{pkg.description}</Text>
              </View>
              <Text style={s.price}>{pkg.displayPrice}</Text>
            </Pressable>
          ))}
          {!loading && unavailable && (
            <View style={[s.card, { backgroundColor: '#F8F1E4' }]}>
              <Text style={s.item}>
                Live App Store prices appear once products exist in group Divi Mood Pro. Suggested: Weekly {SUGGESTED_PRICES[PRODUCT_WEEKLY].display}, Monthly {SUGGESTED_PRICES[PRODUCT_MONTHLY].display}, Annual {SUGGESTED_PRICES[PRODUCT_ANNUAL].display}, Lifetime {SUGGESTED_PRICES[PRODUCT_LIFETIME].display}.
              </Text>
            </View>
          )}
          {!!note && <Text style={s.note}>{note}</Text>}

          <Pressable onPress={restore} disabled={busy} accessibilityLabel="Restore Purchases" style={s.restore}>
            <Text style={s.restoreTxt}>Restore Purchases</Text>
          </Pressable>
          <Pressable onPress={() => Linking.openURL('https://klenzer.online/divi-mood/terms')} accessibilityLabel="Terms of Use"><Text style={s.link}>Terms of Use</Text></Pressable>
          <Pressable onPress={() => Linking.openURL('https://klenzer.online/divi-mood/privacy')} accessibilityLabel="Privacy Policy"><Text style={s.link}>Privacy Policy</Text></Pressable>
          <Pressable onPress={onClose} style={s.close} accessibilityLabel="Continue without Pro"><Text style={s.closeTxt}>Not now</Text></Pressable>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );

  if (asScreen) return visible ? body : null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={dismiss}>
      {body}
    </Modal>
  );
}

const closeSize = PAYWALL_CLOSE_MIN_TOUCH_PT;

const s = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 12, paddingTop: 4 },
  closeX: {
    minWidth: closeSize,
    minHeight: closeSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: closeSize / 2,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  closeXGlyph: { fontSize: 28, lineHeight: 30, color: C.ink, fontWeight: '400' },
  scroll: { paddingHorizontal: 22, paddingTop: 0, paddingBottom: 28, alignItems: 'center' },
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
  close: { marginTop: 8, paddingVertical: 8 },
  closeTxt: { color: C.sub, fontWeight: '700' },
});