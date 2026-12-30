/* eslint-disable @typescript-eslint/no-require-imports -- each test needs a fresh copy of the module */
const mockCalls: string[] = [];
let mockGranted = false;
let mockVersion = 34;
let mockTags: Record<string, string> = {};
const mockStore = new Map<string, string>();

jest.mock('react-native', () => ({ Platform: { OS: 'android', get Version() { return mockVersion; } } }));
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { extra: { oneSignalAppId: 'app-id' } } } }));
jest.mock('expo-notifications', () => ({ getPermissionsAsync: async () => ({ granted: mockGranted }) }));
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: async (k: string) => mockStore.get(k) ?? null,
    setItem: async (k: string, v: string) => { mockStore.set(k, v); },
    removeItem: async (k: string) => { mockStore.delete(k); },
  },
}));
jest.mock('react-native-onesignal', () => ({
  OneSignal: {
    initialize: (id: string) => mockCalls.push(`init:${id}`),
    Notifications: { requestPermission: async () => { mockCalls.push('requestPermission'); return true; } },
    User: {
      addTags: (t: Record<string, string>) => mockCalls.push(`add:${Object.keys(t).sort().join(',')}`),
      getTags: async () => mockTags,
      removeTags: (k: string[]) => mockCalls.push(`remove:${k.join(',')}`),
    },
  },
}));

type Mod = typeof import('./onesignal.android');
let mod: Mod;
let choice: typeof import('./pushChoice');
const settle = () => new Promise((r) => setTimeout(r, 20));
const ALL_ON = { periodExpected: true, fertileWindow: true, dailyMood: true };
const CONNECTED = ['init:app-id', 'add:local_helpful_reminders,max_helpful_per_day,min_helpful_per_day'];

beforeEach(() => {
  mockCalls.length = 0;
  mockGranted = false;
  mockVersion = 34;
  mockTags = {};
  mockStore.clear();
  jest.resetModules();
  mod = require('./onesignal.android');
  choice = require('./pushChoice');
});

describe('OneSignal on Android', () => {
  it('is not started while notifications are not allowed', async () => {
    mod.initOneSignal();
    mod.syncOneSignalReminderTags(ALL_ON);
    await settle();
    expect(mockCalls).toEqual([]);
  });

  it('starts once when permission is granted later, even during a running check', async () => {
    mod.initOneSignal();
    mockGranted = true;
    mod.initOneSignal();
    mod.syncOneSignalReminderTags(ALL_ON);
    await settle();
    expect(mockCalls).toEqual(CONNECTED);
  });

  it('never sends which reminders are on or off', async () => {
    mockGranted = true;
    mod.syncOneSignalReminderTags(ALL_ON);
    await settle();
    mod.syncOneSignalReminderTags({ periodExpected: false, fertileWindow: false, dailyMood: false });
    await settle();
    expect(mockCalls).toEqual(CONNECTED);
    expect(mockCalls.join()).not.toMatch(/reminder_/);
  });

  it('removes only the old labels that are still stored', async () => {
    mockGranted = true;
    mockTags = { reminder_period: '1', reminder_mood: '0', other: 'x' };
    mod.initOneSignal();
    await settle();
    expect(mockCalls).toEqual([...CONNECTED, 'remove:reminder_period,reminder_mood']);
  });

  it('on Android 12 and older waits for the choice made in the app', async () => {
    mockGranted = true;
    mockVersion = 31;
    mod.initOneSignal();
    await settle();
    expect(mockCalls).toEqual([]);
    await choice.recordPushAllowed();
    mod.initOneSignal();
    await settle();
    expect(mockCalls).toEqual(CONNECTED);
  });
});
