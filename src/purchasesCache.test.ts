import { getPaywallPlansSync } from './purchasesCache';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
}));

describe('purchasesCache sync read', () => {
  it('does not expose hardcoded purchasable prices before StoreKit returns', () => {
    const { plans, source } = getPaywallPlansSync();
    expect(plans).toEqual([]);
    expect(source).toBe('loading');
    expect(plans.some((p) => /\$\d/.test(p.displayPrice))).toBe(false);
  });
});
