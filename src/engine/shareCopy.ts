import { APP_STORE_LINK, storeLink, type OS } from './storeLinks';

export { APP_STORE_LINK };

/** Share note with the store link for this platform (App Store by default). */
export function shareAppMessage(os: OS = 'ios'): string {
  return `Meet Divi, a gentle companion for moods and cycles.\n${storeLink(os)}`;
}
