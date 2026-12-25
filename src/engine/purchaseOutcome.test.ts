import {
  PURCHASE_FAILED_MESSAGE,
  failedOutcome,
  isUserCancelledPurchase,
  purchaseFailureMessage,
} from './purchaseOutcome';

describe('purchase cancel vs error', () => {
  it('treats StoreKit / expo-iap user cancellations as quiet cancels', () => {
    expect(isUserCancelledPurchase({ code: 'user-cancelled' })).toBe(true);
    expect(isUserCancelledPurchase({ code: 'E_USER_CANCELLED' })).toBe(true);
    expect(isUserCancelledPurchase({ code: 'E_USER_CANCELED' })).toBe(true);
    expect(isUserCancelledPurchase({ responseCode: 1 })).toBe(true);
    expect(isUserCancelledPurchase({ message: 'Purchase cancelled by user' })).toBe(true);
  });

  it('does not treat real store failures as cancellations', () => {
    expect(isUserCancelledPurchase({ code: 'network-error', message: 'offline' })).toBe(false);
    expect(isUserCancelledPurchase({ code: 'sku-not-found' })).toBe(false);
    expect(isUserCancelledPurchase({ code: 'purchase-error', message: 'Unable to complete purchase' })).toBe(false);
    expect(isUserCancelledPurchase(null)).toBe(false);
  });

  it('returns a user-friendly alert message for real purchase errors', () => {
    expect(purchaseFailureMessage({ code: 'network-error' })).toMatch(/internet connection/i);
    expect(purchaseFailureMessage({ code: 'sku-not-found' })).toMatch(/not available/i);
    expect(purchaseFailureMessage({ code: 'already-owned' })).toMatch(/Restore Purchases/);
    expect(purchaseFailureMessage({ code: 'purchase-error' })).toBe(PURCHASE_FAILED_MESSAGE);
    expect(failedOutcome({ code: 'purchase-error' })).toEqual({
      status: 'failed',
      message: PURCHASE_FAILED_MESSAGE,
    });
  });
});
