// Play Console (2026-11-16, release 3 / 0.3.0) flagged two things:
//  1. "deprecated APIs or parameters for edge-to-edge": the app theme set
//     android:statusBarColor / android:navigationBarColor, which Android 15
//     deprecated (apps targeting 35+ are always edge-to-edge, and those
//     attributes are ignored). This removes them from the theme.
//  2. "resizability and orientation restrictions": the manifest locked the
//     game to portrait. The lock is gone from the manifest; instead, phones
//     (smallest width under 600dp) are held in portrait at launch, which is
//     the pattern Android recommends. Tablets, foldables and Chromebooks can
//     rotate and resize freely; the app lays out in a centred column there.
const { withAndroidManifest, withAndroidStyles, withMainActivity } = require('expo/config-plugins');

const MARK = '// withLargeScreens: portrait on phones only';

function stripOrientation(config) {
  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    for (const act of app?.activity ?? []) {
      delete act.$['android:screenOrientation'];
      delete act.$['android:resizeableActivity'];
      delete act.$['android:maxAspectRatio'];
      delete act.$['android:minAspectRatio'];
    }
    if (app) delete app.$['android:resizeableActivity'];
    return cfg;
  });
}

function stripBarColours(config) {
  return withAndroidStyles(config, (cfg) => {
    const deprecated = new Set([
      'android:statusBarColor',
      'android:navigationBarColor',
      'android:navigationBarDividerColor',
      'android:enforceStatusBarContrast',
      'android:enforceNavigationBarContrast',
      'android:windowTranslucentStatus',
      'android:windowTranslucentNavigation',
    ]);
    for (const style of cfg.modResults.resources.style ?? []) {
      if (style.item) style.item = style.item.filter((it) => !deprecated.has(it.$.name));
    }
    return cfg;
  });
}

function phonePortrait(config) {
  return withMainActivity(config, (cfg) => {
    let src = cfg.modResults.contents;
    if (cfg.modResults.language !== 'kt' || src.includes(MARK)) return cfg;
    if (!src.includes('import android.content.pm.ActivityInfo')) {
      src = src.replace(/^(package [^\n]+\n)/, '$1import android.content.pm.ActivityInfo\n');
    }
    const lock = [
      `    ${MARK}`,
      '    if (resources.configuration.smallestScreenWidthDp < 600) {',
      '      requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_PORTRAIT',
      '    }',
      '',
    ].join('\n');
    if (!/\n(\s*)super\.onCreate\(/.test(src)) throw new Error('withLargeScreens: MainActivity.onCreate not found');
    src = src.replace(/\n(\s*)super\.onCreate\(/, `\n${lock}$1super.onCreate(`);
    cfg.modResults.contents = src;
    return cfg;
  });
}

module.exports = function withLargeScreens(config) {
  return phonePortrait(stripBarColours(stripOrientation(config)));
};
