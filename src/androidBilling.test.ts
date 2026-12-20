import { entitledFrom, needsAcknowledge, pickOfferToken, storeText } from './androidBilling';
import { PRO_PRODUCT_IDS, PRO_SUBSCRIPTION_IDS, PRODUCT_LIFETIME, hasProEntitlement } from './engine/entitlement';
import { shouldShowAds } from './engine/adGate';

describe('android billing helpers', () => {
  it('prefers a trial offer token, then the base plan offer', () => {
    expect(pickOfferToken([{ id: 'x', offerTokenAndroid: 'trial', paymentMode: 'free-trial' }, { id: null, offerTokenAndroid: 'base' }])).toBe('trial');
    expect(pickOfferToken([{ id: null, offerTokenAndroid: 'base' }])).toBe('base');
    expect(pickOfferToken(undefined)).toBeNull();
  });

  it('every one of the 4 Pro plans entitles the user and switches ads off', () => {
    expect(PRO_PRODUCT_IDS).toHaveLength(4);
    expect(PRO_SUBSCRIPTION_IDS).toHaveLength(3);
    for (const id of PRO_PRODUCT_IDS) {
      expect(hasProEntitlement([id])).toBe(true);
      expect(entitledFrom([{ productId: id, purchaseState: 'purchased' }], PRO_PRODUCT_IDS)).toBe(true);
      expect(shouldShowAds(hasProEntitlement([id]))).toBe(false);
    }
    expect(PRO_PRODUCT_IDS).toContain(PRODUCT_LIFETIME);
    expect(shouldShowAds(hasProEntitlement([]))).toBe(true);
  });

  it('pending or suspended purchases do not remove ads', () => {
    const ids = PRO_PRODUCT_IDS;
    expect(entitledFrom([{ productId: ids[0], purchaseState: 'pending' }], ids)).toBe(false);
    expect(entitledFrom([{ productId: ids[1], purchaseState: 'purchased', isSuspendedAndroid: true }], ids)).toBe(false);
  });

  it('flags unacknowledged purchases and rewrites store wording on Android', () => {
    const ids = PRO_PRODUCT_IDS;
    expect(needsAcknowledge({ productId: ids[3], purchaseState: 'purchased', isAcknowledgedAndroid: false }, ids)).toBe(true);
    expect(storeText('your Apple ID', 'android')).toBe('your Google account');
  });
});
