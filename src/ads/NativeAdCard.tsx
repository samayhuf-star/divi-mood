
import React, { useEffect, useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { shouldShowNative } from '../engine/adGate';
import { trackAdEvent } from '../analytics';
import { C, cardShadow } from '../theme';
import { nativeUnitId } from './config';
import { areAdsReady, preferNonPersonalizedAds, waitForAdsReady } from './init';

type AdsMod = typeof import('react-native-google-mobile-ads');
type NativeAdInstance = Awaited<ReturnType<AdsMod['NativeAd']['createForAdRequest']>>;

/**
 * Native ad card styled like a Journal history row, shown in the
 * "Earlier days" list for free users only. Always labelled "Ad".
 */
export function NativeAdCard({ entitled, historyCount }: { entitled: boolean; historyCount: number }) {
  const show = Platform.OS !== 'web' && shouldShowNative({ entitled, historyCount });
  const [mod, setMod] = useState<AdsMod | null>(null);
  const [ad, setAd] = useState<NativeAdInstance | null>(null);

  useEffect(() => {
    if (!show) return;
    let cancelled = false;
    let loadedAd: NativeAdInstance | null = null;
    void (async () => {
      if (!areAdsReady()) await waitForAdsReady();
      if (cancelled || !areAdsReady()) return;
      try {
        const ads = await import('react-native-google-mobile-ads');
        const n = await ads.NativeAd.createForAdRequest(nativeUnitId(), {
          requestNonPersonalizedAdsOnly: preferNonPersonalizedAds(),
        });
        if (cancelled) { n.destroy(); return; }
        loadedAd = n;
        setMod(ads);
        setAd(n);
      } catch {
        /* no fill or native module missing — render nothing */
      }
    })();
    return () => {
      cancelled = true;
      loadedAd?.destroy();
    };
  }, [show]);

  if (!show || !mod || !ad) return null;
  const { NativeAdView, NativeAsset, NativeAssetType, NativeMediaView } = mod;

  return (
    <NativeAdView nativeAd={ad} style={[styles.card, cardShadow]}>
      <View style={styles.row}>
        {ad.icon ? (
          <NativeAsset assetType={NativeAssetType.ICON}>
            <Image source={{ uri: ad.icon.url }} style={styles.icon} />
          </NativeAsset>
        ) : null}
        <View style={{ flex: 1 }}>
          <View style={styles.headRow}>
            <Text style={styles.badge}>Ad</Text>
            <NativeAsset assetType={NativeAssetType.HEADLINE}>
              <Text style={styles.headline} numberOfLines={1}>{ad.headline}</Text>
            </NativeAsset>
          </View>
          {ad.advertiser ? (
            <NativeAsset assetType={NativeAssetType.ADVERTISER}>
              <Text style={styles.advertiser} numberOfLines={1}>{ad.advertiser}</Text>
            </NativeAsset>
          ) : null}
        </View>
      </View>
      {ad.mediaContent ? <NativeMediaView resizeMode="cover" style={styles.media} /> : null}
      {ad.body ? (
        <NativeAsset assetType={NativeAssetType.BODY}>
          <Text style={styles.body} numberOfLines={2}>{ad.body}</Text>
        </NativeAsset>
      ) : null}
      {ad.callToAction ? (
        <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
          <View style={styles.cta} onTouchEnd={() => trackAdEvent('ad_click_native')}>
            <Text style={styles.ctaTxt}>{ad.callToAction}</Text>
          </View>
        </NativeAsset>
      ) : null}
    </NativeAdView>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 12, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 40, height: 40, borderRadius: 10 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  badge: { fontSize: 10, fontWeight: '800', color: C.sub, borderWidth: 1, borderColor: C.sub, borderRadius: 4, paddingHorizontal: 4 },
  headline: { flex: 1, color: C.ink, fontWeight: '700' },
  advertiser: { color: C.sub, fontSize: 12, fontWeight: '700', marginTop: 2 },
  media: { width: '100%', height: 150, borderRadius: 12, marginTop: 8 },
  body: { color: C.sub, fontSize: 13, marginTop: 6 },
  cta: { marginTop: 8, alignSelf: 'flex-start', backgroundColor: C.cta, borderRadius: 14, paddingVertical: 6, paddingHorizontal: 14 },
  ctaTxt: { color: C.ctaText, fontWeight: '800', fontSize: 13 },
});
