import { APP_STORE_LINK, shareAppMessage } from './shareCopy';

test('share copy includes a warm line and the App Store link', () => {
  const message = shareAppMessage();
  expect(message).toContain('gentle companion');
  expect(message).toContain(APP_STORE_LINK);
  expect(APP_STORE_LINK).toBe('https://apps.apple.com/app/id6835859517');
  expect(message).not.toMatch(/\bAI\b|medical advice/i);
});
