const fs = require('fs');
const path = require('path');

/** Google's public sample publisher. Its IDs serve test ads only. */
const TEST_PUBLISHER = 'ca-app-pub-3940256099942544';
const BUNDLE_ID = 'com.samay.wifeymood';

/**
 * Problems that must stop a store build. Returns a list so every missing item is
 * reported at once. Never includes file contents or keys in the messages.
 */
function releaseProblems({ root, platform, admob, oneSignalAppId }) {
  const problems = [];
  const platforms = platform ? [platform] : ['ios', 'android'];

  for (const p of platforms) {
    const file = p === 'ios' ? 'GoogleService-Info.plist' : 'google-services.json';
    const full = path.join(root, file);
    if (!fs.existsSync(full)) problems.push(`${file} is missing (Firebase config for ${BUNDLE_ID})`);
    else if (!fs.readFileSync(full, 'utf8').includes(BUNDLE_ID)) problems.push(`${file} is not for ${BUNDLE_ID}`);

    const check = (key, pattern) => {
      const id = admob[key] || '';
      if (!pattern.test(id)) problems.push(`admob.config.js ${key} is missing or a placeholder`);
      else if (id.startsWith(TEST_PUBLISHER)) problems.push(`admob.config.js ${key} is a Google test ID`);
    };
    check(`${p}AppId`, /^ca-app-pub-\d{16}~\d{10}$/);
    for (const unit of ['Banner', 'Interstitial', 'Rewarded', 'Native', 'AppOpen']) {
      check(`${p}${unit}UnitId`, /^ca-app-pub-\d{16}\/\d{10}$/);
    }
  }

  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(oneSignalAppId || '')) {
    problems.push('app.json extra.oneSignalAppId is missing or a placeholder');
  }
  return problems;
}

/** Stop an EAS production build with a clear list when something is missing. */
function assertReleaseReady(input, env = process.env) {
  if (env.EAS_BUILD !== 'true' || env.EAS_BUILD_PROFILE !== 'production') return;
  const problems = releaseProblems({ ...input, platform: env.EAS_BUILD_PLATFORM });
  if (problems.length) {
    throw new Error(`Divi Mood release build stopped. Fix these first:\n- ${problems.join('\n- ')}`);
  }
}

module.exports = { assertReleaseReady, releaseProblems };
