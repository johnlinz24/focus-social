/**
 * Caps parallel C++ compiles in the app's native build. On a PC with ~8 GB of RAM, ninja's default (cores + 2)
 * runs out of memory and fails with "cannot open file … unspecified system_category error".
 */
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '-DCMAKE_JOB_POOLS=compile=';

module.exports = function withCmakeJobPool(config, { jobs = 3 } = {}) {
  return withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.contents.includes(MARKER)) return cfg;
    cfg.modResults.contents = cfg.modResults.contents.replace(
      /defaultConfig \{\n/,
      `defaultConfig {\n        externalNativeBuild {\n            cmake {\n                arguments "${MARKER}${jobs}", "-DCMAKE_JOB_POOL_COMPILE=compile"\n            }\n        }\n`
    );
    return cfg;
  });
};
