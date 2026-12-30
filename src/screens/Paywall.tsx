import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Penguin from '../components/Penguin';
import { C, cardShadow, serif } from '../theme';
import {
  buyProduct,
  loadPackages,
  restorePurchases,
  type StoreProduct,
} from '../purchases';
import {
  catalogStatusFromLoad,
  shouldShowPurchasablePlans,
  type PaywallCatalogStatus,
} from '../engine/paywallProducts';
import { restoreMessage, STORE_UNAVAILABLE_MESSAGE } from '../engine/purchaseOutcome';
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
  'If a free trial is shown on a plan, it applies to that plan and turns into a paid subscription unless you cancel. Cancel any time in the App Store. Payment is charged to your Apple ID at confirmation. Purchase renews automatically unless you cancel at least 24 hours before the period ends. Renewal may be charged within 24 hours prior to period end. Lifetime is a one-time purchase and does not renew. Manage subscriptions in App Store account settings.';

const BENEFITS = [
  'Advanced insights and estimate meter',
  'Full predictions history and averages',
  'Custom reminder times and pill nudges',
  'Accent themes and CSV export',
  'Up to five people',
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
  const [catalogStatus, setCatalogStatus] = useState<PaywallCatalogStatus>('loading');
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [note, setNote] = useState('');
  const mountAt = useRef(0);
  const shownLogged = useRef(false);
  const { height } = useWindowDimensions();
  const peng = height < 700 ? 108 : 148;

  const applyCatalog = useCallback((live: StoreProduct[], unavailable: boolean) => {
    const status = catalogStatusFromLoad({ loading: false, packages: live, unavailable });
    setPackages(status === 'ready' ? live : []);
    setCatalogStatus(status);
  }, []);

  const retryCatalog = useCallback(() => {
    setCatalogStatus('loading');
    setPackages([]);
    setNote('');
    void loadPackages().then(({ packages: live, unavailable }) => {
      applyCatalog(live, unavailable);
    });
  }, [applyCatalog]);

  useEffect(() => {
    if (!visible) {
      shownLogged.current = false;
      return;
    }
    mountAt.current = Date.now();
    let active = true;
    void loadPackages().then(({ packages: live, unavailable }) => {
      if (!active) return;
      applyCatalog(live, unavailable);
    });
    return () => { active = false; };
  }, [visible, applyCatalog]);

  useLayoutEffect(() => {
    if (!visible || shownLogged.current) return;
    if (catalogStatus === 'loading') return;
    const loadMs = Math.max(0, Date.now() - (mountAt.current || Date.now()));
    trackPaywallShown(placement, loadMs);
    shownLogged.current = true;
  }, [visible, catalogStatus, placement]);

  const resetCatalogUi = () => {
    setPackages([]);
    setCatalogStatus('loading');
    setNote('');
  };

  const dismiss = () => {
    trackPaywallDismissed(placement);
    resetCatalogUi();
    onClose();
  };

  const buy = async (pkg: StoreProduct) => {
    if (!shouldShowPurchasablePlans(catalogStatus)) return;
    setBuyingId(pkg.id);
    setNote('');
    trackPurchaseStarted(pkg.id);
    const outcome = await buyProduct(pkg.id);
    setBuyingId(null);
    if (outcome.status === 'success') {
      trackPurchaseCompleted(pkg.id);
      await onChanged();
      resetCatalogUi();
      onClose();
      return;
    }
    if (outcome.status === 'cancelled') return;
    Alert.alert('Purchase unavailable', outcome.message);
  };

  const restore = async () => {
    setRestoring(true);
    const outcome = await restorePurchases();
    setRestoring(false);
    if (outcome === 'restored') {
      trackPurchaseRestored();
      await onChanged();
      resetCatalogUi();
      onClose();
    } else {
      Alert.alert('Restore Purchases', restoreMessage(outcome));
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

          {catalogStatus === 'loading' && (
            <View style={s.stateBox} accessibilityLabel="Loading App Store plans">
              <ActivityIndicator color={C.pink} />
              <Text style={s.stateText}>Loading plans from the App Store…</Text>
            </View>
          )}

          {catalogStatus === 'unavailable' && (
            <View style={s.stateBox} accessibilityLabel="App Store plans unavailable">
              <Text style={s.stateText}>{STORE_UNAVAILABLE_MESSAGE}</Text>
              <Pressable onPress={retryCatalog} style={s.retry} accessibilityLabel="Retry loading plans">
                <Text style={s.retryTxt}>Try again</Text>
              </Pressable>
            </View>
          )}

          {shouldShowPurchasablePlans(catalogStatus) && packages.map((pkg) => {
            const buying = buyingId === pkg.id;
            return (
              <Pressable
                key={pkg.id}
                disabled={!!buyingId}
                onPress={() => buy(pkg)}
                style={[s.plan, cardShadow, pkg.annual && s.planOn]}
                accessibilityLabel={`Start ${pkg.title}`}
              >
                <View style={{ flex: 1 }}>
                  {!pkg.lifetime && (pkg.annual || !!pkg.introductoryOffer) && (
                    <Text style={s.badge}>{[pkg.annual && 'Best value', pkg.introductoryOffer].filter(Boolean).join(' · ')}</Text>
                  )}
                  {pkg.lifetime && <Text style={s.badge}>One-time purchase</Text>}
                  <Text style={s.planTitle} numberOfLines={2}>{pkg.title}</Text>
                  <Text style={s.planSub} numberOfLines={2}>{pkg.description}</Text>
                </View>
                {buying ? (
                  <ActivityIndicator color={C.pink} accessibilityLabel="Processing purchase" />
                ) : (
                  <View>
                    <Text style={s.price}>{pkg.displayPrice}</Text>
                    {!!pkg.billingPeriod && <Text style={s.period}>{pkg.billingPeriod}</Text>}
                  </View>
                )}
              </Pressable>
            );
          })}
          {!!note && <Text style={s.note}>{note}</Text>}

          <Pressable onPress={restore} disabled={restoring || !!buyingId} accessibilityLabel="Restore Purchases" style={s.restore}>
            {restoring ? <ActivityIndicator color="#fff" /> : <Text style={s.restoreTxt}>Restore Purchases</Text>}
          </Pressable>
          <Pressable onPress={() => Linking.openURL('https://klenzer.online/divi-mood/terms')} accessibilityLabel="Terms of Use"><Text style={s.link}>Terms of Use</Text></Pressable>
          <Pressable onPress={() => Linking.openURL('https://klenzer.online/divi-mood/privacy')} accessibilityLabel="Privacy Policy"><Text style={s.link}>Privacy Policy</Text></Pressable>
          <Pressable onPress={() => { resetCatalogUi(); onClose(); }} style={s.close} accessibilityLabel="Continue without Pro"><Text style={s.closeTxt}>Not now</Text></Pressable>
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
  stateBox: { alignSelf: 'stretch', marginTop: 16, backgroundColor: '#fff', borderRadius: 20, padding: 18, alignItems: 'center', gap: 10 },
  stateText: { color: C.sub, textAlign: 'center', lineHeight: 20 },
  retry: { marginTop: 4, backgroundColor: C.solid, borderRadius: 20, paddingVertical: 12, paddingHorizontal: 22, minHeight: 44, justifyContent: 'center' },
  retryTxt: { color: '#fff', fontWeight: '800', fontSize: 15 },
  plan: { alignSelf: 'stretch', marginTop: 10, backgroundColor: '#fff', borderRadius: 20, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderColor: 'transparent', minHeight: 72 },
  planOn: { borderColor: '#8EAAE8', backgroundColor: '#F4F7FF' },
  badge: { color: C.pink, fontSize: 11, fontWeight: '800', letterSpacing: 0.3, marginBottom: 4 },
  planTitle: { color: C.ink, fontWeight: '800', fontSize: 16 },
  planSub: { color: C.sub, fontSize: 12, marginTop: 2 },
  price: { color: C.ink, fontWeight: '800', fontSize: 16, minWidth: 72, textAlign: 'right' },
  period: { color: C.sub, fontSize: 12, textAlign: 'right' },
  note: { color: '#8E4A5C', marginTop: 12, textAlign: 'center' },
  restore: { marginTop: 18, alignSelf: 'stretch', backgroundColor: C.solid, borderRadius: 24, paddingVertical: 15, alignItems: 'center', minHeight: 48, justifyContent: 'center' },
  restoreTxt: { color: '#fff', fontWeight: '800', fontSize: 16 },
  link: { color: C.pink, fontWeight: '700', fontSize: 15, marginTop: 12 },
  close: { marginTop: 8, paddingVertical: 8 },
  closeTxt: { color: C.sub, fontWeight: '700' },
});
