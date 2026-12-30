/** Classify StoreKit / Play Billing purchase outcomes for paywall UI. */

export type PurchaseOutcome =
  | { status: 'success' }
  | { status: 'cancelled' }
  | { status: 'failed'; message: string };

const CANCEL_CODES = new Set([
  'user-cancelled',
  'user-canceled',
  'usercancelled',
  'usercanceled',
  'e_user_cancelled',
  'e_user_canceled',
  'e_user_cancel',
  'cancelled',
  'canceled',
]);

function normalizeCode(code: unknown): string {
  if (typeof code === 'number' && code === 1) return 'user-cancelled';
  if (typeof code !== 'string') return '';
  return code.trim().toLowerCase().replace(/[\s]+/g, '-');
}

function codeFrom(error: unknown): string {
  if (!error || typeof error !== 'object') return '';
  const rec = error as { code?: unknown; responseCode?: unknown };
  return normalizeCode(rec.code) || normalizeCode(rec.responseCode);
}

function messageFrom(error: unknown): string {
  if (!error) return '';
  if (typeof error === 'string') return error;
  if (typeof error === 'object' && 'message' in error && typeof (error as { message: unknown }).message === 'string') {
    return (error as { message: string }).message;
  }
  return '';
}

/** True when the shopper dismissed the store sheet. These stay quiet in the UI. */
export function isUserCancelledPurchase(error: unknown): boolean {
  const code = codeFrom(error);
  if (code && (CANCEL_CODES.has(code) || CANCEL_CODES.has(code.replace(/_/g, '-')))) return true;
  const message = messageFrom(error).toLowerCase();
  return /\b(user cancelled|user canceled|purchase cancelled|purchase canceled|cancelled by (the )?user|canceled by (the )?user)\b/.test(message);
}

export const PURCHASE_FAILED_MESSAGE =
  'The App Store could not complete this purchase. Please try again, or restore purchases if you already paid.';

export const STORE_UNAVAILABLE_MESSAGE =
  'The App Store could not load Divi Mood Pro plans. Check your connection and try again.';

export const RESTORE_NONE_MESSAGE =
  'No active Divi Mood Pro purchase was found for this Apple ID. If you already bought Pro, confirm you are signed in with the same Apple ID and try again.';

export const RESTORE_FAILED_MESSAGE =
  'Purchases could not be restored right now. Check your connection and try again.';

export type RestoreOutcome = 'restored' | 'none' | 'failed';

export function restoreMessage(outcome: Exclude<RestoreOutcome, 'restored'>): string {
  return outcome === 'none' ? RESTORE_NONE_MESSAGE : RESTORE_FAILED_MESSAGE;
}

/** User-facing copy for a real purchase failure. Never used for cancellations. */
export function purchaseFailureMessage(error?: unknown): string {
  const code = codeFrom(error);
  if (code === 'network-error' || code === 'service-timeout') {
    return 'Network connection error. Please check your internet connection and try again.';
  }
  if (code === 'billing-unavailable' || code === 'iap-not-available' || code === 'feature-not-supported') {
    return 'In-app purchases are unavailable on this device or Apple ID right now.';
  }
  if (code === 'item-unavailable' || code === 'sku-not-found' || code === 'query-product') {
    return 'This plan is not available from the App Store right now. Please try again later.';
  }
  if (code === 'already-owned') {
    return 'This plan is already owned. Use Restore Purchases to unlock Divi Mood Pro.';
  }
  return PURCHASE_FAILED_MESSAGE;
}

export function cancelledOutcome(): PurchaseOutcome {
  return { status: 'cancelled' };
}

export function failedOutcome(error?: unknown): PurchaseOutcome {
  return { status: 'failed', message: purchaseFailureMessage(error) };
}

export function successOutcome(): PurchaseOutcome {
  return { status: 'success' };
}
