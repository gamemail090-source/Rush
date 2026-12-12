// Wires Google Play Games Services into the Android build:
//   <meta-data android:name="com.google.android.gms.games.APP_ID"
//              android:value="@string/game_services_project_id"/>
// The project ID comes from app.json → expo.extra.playGamesProjectId
// (Play Console → Play Games Services → Configuration; it is a long number).
// With no ID set, the plugin does nothing and the game runs with local bests only.
const { withAndroidManifest, withStringsXml, AndroidConfig } = require('expo/config-plugins');

const META = 'com.google.android.gms.games.APP_ID';
const STRING = 'game_services_project_id';

module.exports = function withPlayGames(config) {
  const projectId = String(config.extra?.playGamesProjectId ?? '').trim();
  if (!projectId) return config;

  config = withStringsXml(config, (cfg) => {
    cfg.modResults = AndroidConfig.Strings.setStringItem(
      [{ $: { name: STRING, translatable: 'false' }, _: projectId }],
      cfg.modResults,
    );
    return cfg;
  });

  return withAndroidManifest(config, (cfg) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults);
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(app, META, `@string/${STRING}`);
    return cfg;
  });
};
