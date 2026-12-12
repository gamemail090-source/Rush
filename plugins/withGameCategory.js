// Marks the app as a game in AndroidManifest.xml (android:appCategory="game").
// On Android 16+, Play exempts games from the large-screen orientation/resizability rules.
// (The same plugin is used in the studio's other app.)
const { withAndroidManifest } = require('expo/config-plugins');

module.exports = function withGameCategory(config) {
  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    if (app) app.$['android:appCategory'] = 'game';
    return cfg;
  });
};
