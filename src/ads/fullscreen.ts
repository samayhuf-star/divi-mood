
import { canShowAppOpen, canShowFullscreenAd, canShowInterstitial } from '../engine/adGate';
import { adCaps } from './remoteConfig';
import { isFirstAdSession } from './session';

/** Runtime context shared by all full-screen ad decisions. Updated from App.tsx. */
interface Ctx {
  entitled: boolean;
  onboarding: boolean;
  paywallVisible: boolean;
  locked: boolean;
  lastPaywallClosedAt: number | null;
}

const ctx: Ctx = { entitled: false, onboarding: true, paywallVisible: false, locked: false, lastPaywallClosedAt: null };
let lastFullscreenAt: number | null = null;
let shownThisSession = 0;
let fullScreenAdShowing = false;

export function setAdContext(patch: Partial<Omit<Ctx, 'lastPaywallClosedAt'>>): void {
  if (patch.paywallVisible === false && ctx.paywallVisible) ctx.lastPaywallClosedAt = Date.now();
  Object.assign(ctx, patch);
}

export function getAdContext(): Readonly<Ctx> {
  return ctx;
}

/** A full-screen ad (including rewarded) is on screen; used to avoid stacking app-open ads. */
export function setFullScreenAdShowing(v: boolean): void {
  fullScreenAdShowing = v;
}

export function recordFullscreenShown(): void {
  lastFullscreenAt = Date.now();
  shownThisSession += 1;
}

export function interstitialAllowed(entitled: boolean): boolean {
  return canShowInterstitial({
    entitled,
    isFirstSession: isFirstAdSession(),
    lastInterstitialAt: lastFullscreenAt,
    shownThisSession,
    onboarding: ctx.onboarding,
    paywallVisible: ctx.paywallVisible,
    lastPaywallClosedAt: ctx.lastPaywallClosedAt,
    now: Date.now(),
    caps: adCaps(),
  });
}

export function appOpenAllowed(): boolean {
  if (fullScreenAdShowing) return false;
  return canShowAppOpen({
    entitled: ctx.entitled,
    onboarding: ctx.onboarding,
    paywallVisible: ctx.paywallVisible,
    locked: ctx.locked,
    isFirstLaunch: isFirstAdSession(),
    lastPaywallClosedAt: ctx.lastPaywallClosedAt,
    lastFullscreenAt,
    shownThisSession,
    now: Date.now(),
    caps: adCaps(),
  });
}

export function fullscreenAllowedNow(entitled: boolean): boolean {
  return canShowFullscreenAd({
    entitled,
    onboarding: ctx.onboarding,
    paywallVisible: ctx.paywallVisible,
    lastPaywallClosedAt: ctx.lastPaywallClosedAt,
    lastFullscreenAt,
    shownThisSession,
    now: Date.now(),
  });
}
