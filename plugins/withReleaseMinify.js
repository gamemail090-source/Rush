// Turns on R8 code shrinking and obfuscation for release builds (Play Console's
// "DEX code optimization" check, 2026-11-10). Debug builds are unaffected.
//
// - gradle.properties: android.enableMinifyInReleaseBuilds=true, which Expo's
//   android/app/build.gradle reads (minifyEnabled). Resource shrinking stays off:
//   React Native looks up bundled images by name, which the shrinker can't see.
// - android/app/proguard-rules.pro: keep-rules for our own native modules and
//   React Native Skia (no rules of its own; 1.0). The
//   libraries (React Native, Expo, Play services, Billing, AdMob, UMP, Review)
//   ship their own rules inside their packages.
//
// The .aab carries R8's mapping file, so Play shows readable crash stack traces.
const { withGradleProperties, withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const MARK = '# --- withReleaseMinify (Checkpoint: Rush) ---';
const RULES = `
${MARK}
# Our local Expo modules (play-games, monetize): Expo reads module and function
# definitions at runtime, so keep their classes and members as written.
-keep class app.checkpoint.rush.** { *; }
# Expo modules API: Kotlin metadata and generic signatures are used for argument conversion.
-keep class kotlin.Metadata { *; }
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,Exceptions
# 1.0: React Native Skia (the painted booth). It ships no consumer rules, and its
# C++ side calls these Java classes by name through JNI.
-keep class com.shopify.reactnative.skia.** { *; }
# Readable crash reports in Play Console (with the mapping file in the .aab).
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
`;

function setProp(props, key, value) {
  const found = props.find((p) => p.type === 'property' && p.key === key);
  if (found) found.value = value;
  else props.push({ type: 'property', key, value });
}

module.exports = function withReleaseMinify(config) {
  config = withGradleProperties(config, (cfg) => {
    setProp(cfg.modResults, 'android.enableMinifyInReleaseBuilds', 'true');
    return cfg;
  });
  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const file = path.join(cfg.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
      if (!current.includes(MARK)) fs.writeFileSync(file, current.trimEnd() + '\n' + RULES);
      return cfg;
    },
  ]);
  return config;
};
