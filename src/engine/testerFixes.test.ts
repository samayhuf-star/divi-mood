import { backAction } from './backNav';
import { shouldAskForReview, MIN_MOOD_DAYS } from './reviewPrompt';
import { TOUR_STEPS, nextTourStep } from './tour';
import { rateUrls, storeLink, storeName, PLAY_STORE_LINK, APP_STORE_LINK } from './storeLinks';
import { shareAppMessage } from './shareCopy';

describe('Android back button', () => {
  it('closes an open sheet first', () => {
    expect(backAction({ tab: 'calendar', sheetOpen: true, confirmExit: true })).toBe('closeSheet');
  });
  it('goes back to Home from another tab', () => {
    expect(backAction({ tab: 'journal', sheetOpen: false, confirmExit: true })).toBe('goHome');
  });
  it('asks before closing on Home', () => {
    expect(backAction({ tab: 'home', sheetOpen: false, confirmExit: true })).toBe('confirmExit');
  });
  it('closes straight away when the user turned the question off', () => {
    expect(backAction({ tab: 'home', sheetOpen: false, confirmExit: false })).toBe('exit');
  });
});

describe('review prompt timing', () => {
  it('waits for enough mood days', () => {
    expect(shouldAskForReview({ moodDays: MIN_MOOD_DAYS - 1, alreadyAsked: false, entitledOrFree: true })).toBe(false);
    expect(shouldAskForReview({ moodDays: MIN_MOOD_DAYS, alreadyAsked: false, entitledOrFree: true })).toBe(true);
  });
  it('asks only once', () => {
    expect(shouldAskForReview({ moodDays: 10, alreadyAsked: true, entitledOrFree: true })).toBe(false);
  });
});

describe('walkthrough', () => {
  it('covers every tab once and ends', () => {
    expect(TOUR_STEPS.map((s) => s.tab)).toEqual(['home', 'calendar', 'journal', 'partner', 'settings']);
    expect(nextTourStep(0)).toBe(1);
    expect(nextTourStep(TOUR_STEPS.length - 1)).toBe('done');
  });
});

describe('store links', () => {
  it('uses Google Play on Android', () => {
    expect(storeLink('android')).toBe(PLAY_STORE_LINK);
    expect(storeName('android')).toBe('Google Play');
    expect(shareAppMessage('android')).toContain('play.google.com');
    expect(rateUrls('android').primary).toBe('market://details?id=com.samay.wifeymood');
  });
  it('keeps the App Store on iOS', () => {
    expect(storeLink('ios')).toBe(APP_STORE_LINK);
    expect(shareAppMessage()).toContain('apps.apple.com');
    expect(rateUrls('ios').fallback).toContain('action=write-review');
  });
});
