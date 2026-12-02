/** App ID used to start OneSignal. Blank and PENDING both mean "not configured yet". */
export function resolveOneSignalAppId(envValue: unknown, extraValue: unknown): string | null {
  const fromEnv = typeof envValue === 'string' ? envValue.trim() : '';
  const fromExtra = typeof extraValue === 'string' ? extraValue.trim() : '';
  const id = fromEnv || fromExtra;
  if (!id || id.toUpperCase() === 'PENDING') return null;
  return id;
}
