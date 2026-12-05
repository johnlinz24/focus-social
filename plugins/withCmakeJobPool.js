/**
 * Caps parallel C++ compiles in every native build (the app and libraries such as Reanimated). On a PC with ~8 GB
 * of RAM, ninja's default (cores + 2) runs out of memory and fails with "cannot open file … unspecified
 * system_category error".
 */
const { withAppBuildGradle, withProjectBuildGradle } = require('expo/config-plugins');

const MARKER = '-DCMAKE_JOB_POOLS=compile=';

function cmakeArgs(jobs) {
  return `"${MARKER}${jobs}", "-DCMAKE_JOB_POOL_COMPILE=compile"`;
}

module.exports = function withCmakeJobPool(config, { jobs = 3 } = {}) {
  config = withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.contents.includes(MARKER)) return cfg;
    cfg.modResults.contents = cfg.modResults.contents.replace(
      /defaultConfig \{\n/,
      `defaultConfig {\n        externalNativeBuild {\n            cmake {\n                arguments ${cmakeArgs(jobs)}\n            }\n        }\n`
    );
    return cfg;
  });
  return withProjectBuildGradle(config, (cfg) => {
    if (cfg.modResults.contents.includes(MARKER)) return cfg;
    cfg.modResults.contents += `
// Added by plugins/withCmakeJobPool: cap C++ compile jobs in library modules too.
subprojects {
  plugins.withId('com.android.library') {
    android.defaultConfig.externalNativeBuild.cmake.arguments(${cmakeArgs(jobs)})
  }
}
`;
    return cfg;
  });
};
