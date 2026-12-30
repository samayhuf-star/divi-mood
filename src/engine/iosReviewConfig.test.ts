import fs from 'fs';
import path from 'path';

const root = path.join(__dirname, '../..');

function readJson(rel: string): any {
  return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
}

describe('iOS App Review config', () => {
  const app = readJson('app.json').expo;

  it('declares remote-notification background mode and does not declare audio', () => {
    const modes: string[] = app.ios.infoPlist.UIBackgroundModes ?? [];
    expect(modes).toContain('remote-notification');
    expect(modes).not.toContain('audio');
  });

  it('disables expo-audio background playback so prebuild cannot add the audio mode', () => {
    const audioPlugin = (app.plugins as unknown[]).find((p) => Array.isArray(p) && p[0] === 'expo-audio') as
      | [string, { enableBackgroundPlayback?: boolean; enableBackgroundRecording?: boolean }]
      | undefined;
    expect(audioPlugin).toBeTruthy();
    expect(audioPlugin?.[1].enableBackgroundPlayback).toBe(false);
    expect(audioPlugin?.[1].enableBackgroundRecording).toBe(false);
  });

  it('keeps AdMob privacy tracking, ATT, and SKAdNetwork configuration consistent', () => {
    expect(app.ios.privacyManifests.NSPrivacyTracking).toBe(true);
    expect(app.ios.privacyManifests.NSPrivacyTrackingDomains).toEqual(
      expect.arrayContaining(['googleads.g.doubleclick.net', 'pagead2.googlesyndication.com']),
    );

    const privacyInfo = fs.readFileSync(path.join(root, 'PrivacyInfo.xcprivacy'), 'utf8');
    expect(privacyInfo).toMatch(/<key>NSPrivacyTracking<\/key>\s*<true\/>/);
    expect(privacyInfo).toContain('googleads.g.doubleclick.net');
    expect(privacyInfo).toContain('pagead2.googlesyndication.com');

    // Dynamic config adds AdMob + ATT plugins.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const configured = require(path.join(root, 'app.config.js'))({ config: app });
    const plugins = configured.plugins as unknown[];
    const ads = plugins.find((p) => Array.isArray(p) && p[0] === 'react-native-google-mobile-ads') as
      | [string, { userTrackingUsageDescription?: string; skAdNetworkItems?: string[] }]
      | undefined;
    const att = plugins.find((p) => Array.isArray(p) && p[0] === 'expo-tracking-transparency') as
      | [string, { userTrackingPermission?: string }]
      | undefined;
    expect(ads?.[1].userTrackingUsageDescription).toMatch(/ads/i);
    expect(ads?.[1].skAdNetworkItems?.length).toBeGreaterThan(10);
    expect(ads?.[1].skAdNetworkItems).toEqual(expect.arrayContaining(['cstr6suwn9.skadnetwork']));
    expect(att?.[1].userTrackingPermission).toBe(ads?.[1].userTrackingUsageDescription);
  });

  it('declares the data the ad, analytics and push SDKs collect, in both copies', () => {
    const declared = app.ios.privacyManifests.NSPrivacyCollectedDataTypes.map((d: any) => d.NSPrivacyCollectedDataType);
    const privacyInfo = fs.readFileSync(path.join(root, 'PrivacyInfo.xcprivacy'), 'utf8');
    expect(declared.length).toBeGreaterThan(0);
    for (const type of declared) expect(privacyInfo).toContain(`<string>${type}</string>`);
    expect(declared).toEqual(expect.arrayContaining([
      'NSPrivacyCollectedDataTypeDeviceID',
      'NSPrivacyCollectedDataTypeAdvertisingData',
      'NSPrivacyCollectedDataTypeProductInteraction',
    ]));
  });

  it('does not claim to be ad-free, sell the old plan name, or promise a trial the store did not offer', () => {
    const files = ['App.tsx', ...['Settings', 'Paywall', 'Insights', 'Cycle', 'Partner', 'NotificationsSettings', 'Onboarding'].map((f) => `src/screens/${f}.tsx`)];
    const text = [...files, 'store/metadata/en-US/description.txt'].map((f) => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
    expect(text).not.toMatch(/no ads|Divi Plus|free for 7 days|7-day free trial|monthly add-on|everything stays on/i);
  });

  it('does not ask for notifications at launch, where it can hide the App Tracking prompt', () => {
    expect(fs.readFileSync(path.join(root, 'src/onesignal.ts'), 'utf8')).not.toContain('requestPermission(');
  });
});
