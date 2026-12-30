import fs from 'fs';
import os from 'os';
import path from 'path';

const root = path.join(__dirname, '../..');
/* eslint-disable @typescript-eslint/no-require-imports */
const { assertReleaseReady, releaseProblems } = require('../../release-guard.js');
const admob = require('../../admob.config.js');
/* eslint-enable @typescript-eslint/no-require-imports */
const oneSignalAppId = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8')).expo.extra.oneSignalAppId;
const production = { EAS_BUILD: 'true', EAS_BUILD_PROFILE: 'production', EAS_BUILD_PLATFORM: 'ios' };

describe('release guard', () => {
  it('passes with the files and IDs in this repo', () => {
    expect(releaseProblems({ root, admob, oneSignalAppId })).toEqual([]);
  });

  it('stops a production build and lists everything missing', () => {
    const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'divi-guard-'));
    const bad = {
      root: empty,
      admob: { ...admob, iosBannerUnitId: 'ca-app-pub-3940256099942544/2934735716', iosAppId: '' },
      oneSignalAppId: 'PENDING',
    };
    expect(() => assertReleaseReady(bad, production)).toThrow(
      /GoogleService-Info\.plist is missing[\s\S]*iosAppId is missing[\s\S]*iosBannerUnitId is a Google test ID[\s\S]*oneSignalAppId/,
    );
    expect(() => assertReleaseReady(bad, {})).not.toThrow();
  });
});
