const fs = require('fs');
const path = require('path');

/**
 * Dynamic Expo config so Firebase google-services paths are only attached when
 * Samay has supplied the real downloads. Never invent keys or stub plists.
 */
module.exports = ({ config }) => {
  const iosPlist = path.join(__dirname, 'GoogleService-Info.plist');
  const androidJson = path.join(__dirname, 'google-services.json');
  const ios = { ...config.ios };
  const android = { ...config.android };

  if (fs.existsSync(iosPlist)) ios.googleServicesFile = './GoogleService-Info.plist';
  else delete ios.googleServicesFile;

  if (fs.existsSync(androidJson)) android.googleServicesFile = './google-services.json';
  else delete android.googleServicesFile;

  return {
    ...config,
    ios,
    android,
  };
};
