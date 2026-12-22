const { withMainActivity } = require("expo/config-plugins");

// react-native-health-connect 5.x opens Health Connect's permission screen through a delegate
// that MainActivity must register when it is created; without it the permission request crashes.
const IMPORT = "import dev.matinzd.healthconnect.permissions.HealthConnectPermissionDelegate";
const CALL = "HealthConnectPermissionDelegate.setPermissionDelegate(this)";

module.exports = function withHealthConnectDelegate(config) {
  return withMainActivity(config, (config) => {
    let source = config.modResults.contents;
    if (!source.includes(CALL)) {
      source = source.replace(/^(package [^\n]+\n)/m, `$1\n${IMPORT}\n`);
      source = source.replace(/super\.onCreate\([^)]*\)/, (match) => `${match}\n    ${CALL}`);
      config.modResults.contents = source;
    }
    return config;
  });
};
