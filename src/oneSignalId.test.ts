import { resolveOneSignalAppId } from './oneSignalId';

describe('resolveOneSignalAppId', () => {
  it('no-ops when the id is missing or PENDING', () => {
    expect(resolveOneSignalAppId(undefined, undefined)).toBeNull();
    expect(resolveOneSignalAppId('', '')).toBeNull();
    expect(resolveOneSignalAppId('PENDING', undefined)).toBeNull();
    expect(resolveOneSignalAppId('pending', 'real-from-extra')).toBeNull();
    expect(resolveOneSignalAppId('  PENDING  ', '')).toBeNull();
    expect(resolveOneSignalAppId(undefined, 'PENDING')).toBeNull();
    expect(resolveOneSignalAppId('', 'pending')).toBeNull();
  });

  it('prefers the env id and falls back to config extra', () => {
    expect(resolveOneSignalAppId('app-from-env', 'PENDING')).toBe('app-from-env');
    expect(resolveOneSignalAppId('', 'app-from-extra')).toBe('app-from-extra');
    expect(resolveOneSignalAppId(undefined, '  app-from-extra  ')).toBe('app-from-extra');
  });
});
