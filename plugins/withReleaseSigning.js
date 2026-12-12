// Checkpoint: Rush. Adds a release signing config to android/app/build.gradle on every prebuild.
// The key location and passwords are NOT stored in this project: Gradle reads them
// from C:\Users\<you>\.gradle\gradle.properties (written by C:\dev\setup-signing-rush.ps1).
const { withAppBuildGradle } = require('expo/config-plugins');

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let gradle = cfg.modResults.contents;
    if (gradle.includes('RUSH_UPLOAD_STORE_FILE')) return cfg; // already applied

    // 1. Release build type: use the upload key when it is configured.
    gradle = gradle.replace(
      /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/,
      "$1signingConfig project.hasProperty('RUSH_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug"
    );

    // 2. Add the release signing config next to the debug one.
    gradle = gradle.replace(
      /signingConfigs\s*\{/,
      `signingConfigs {
        release {
            if (project.hasProperty('RUSH_UPLOAD_STORE_FILE')) {
                storeFile file(RUSH_UPLOAD_STORE_FILE)
                storePassword RUSH_UPLOAD_STORE_PASSWORD
                keyAlias RUSH_UPLOAD_KEY_ALIAS
                keyPassword RUSH_UPLOAD_KEY_PASSWORD
            } else {
                println "WARNING: RUSH_UPLOAD_* not set; release build will be debug-signed and Play will reject it."
            }
        }`
    );

    cfg.modResults.contents = gradle;
    return cfg;
  });
};
