/* https://github.com/import-js/eslint-plugin-import/issues/2181 */
import { dataWithIgnored as data, ignored, modules } from 'core-js-compat/src/data.mjs';
import external from 'core-js-compat/src/external.mjs';
import mappings from 'core-js-compat/src/mapping.mjs';
import helpers from 'core-js-compat/helpers.js';

const { compare, has, semver, sortObjectByKey } = helpers;

for (const scope of [data, external]) {
  for (const [key, entry] of Object.entries(scope)) {
    // Renamed modules share entries. Keep explicit exclusions until each name has been mapped.
    const module = { ...entry };
    const { chrome, ie } = module;

    function map(mappingKey) {
      const [engine, targetKey] = mappingKey.split('To')
        .map(it => it.replace(/(?<lower>[a-z])(?<upper>[A-Z])/, '$<lower>-$<upper>').toLowerCase());
      const version = module[engine];
      if (!version || has(module, targetKey)) return;
      const mapping = mappings[mappingKey];
      if (typeof mapping == 'function') {
        return module[targetKey] = mapping(version);
      }
      const source = semver(version);
      for (const [from, to] of mapping) {
        if (compare(source, '<=', from)) {
          return module[targetKey] = to;
        }
      }
    }

    if (/^(?:es|esnext)\./.test(key)) {
      map('ChromeToCloudflare');
      map('ChromeToDeno');
      map('ChromeToGas');
      map('ChromeToNode');
    }
    // Edge switched to Chromium at 79, so only infer Edge 12 support if Chrome 79 supports the feature too
    if (!has(module, 'edge')) {
      if (ie && chrome <= 79) {
        module.edge = '12';
      } else if (chrome) {
        module.edge = String(Math.max(chrome, 79));
      }
    }
    map('ChromeToElectron');
    map('ChromeToOpera');
    map('ChromeToChromeAndroid');
    map('ChromeToAndroid');
    if (!has(module, 'android') && module['chrome-android']) {
      // https://github.com/mdn/browser-compat-data/blob/main/docs/matching-browser-releases/README.md#version-numbers-for-features-in-android-webview
      module.android = String(Math.max(module['chrome-android'], 37));
    }
    // Only count Presto support if it survived the switch to Chromium 26 in Opera for Android 14
    if (module['chrome-android'] && module['chrome-android'] <= 26) {
      map('OperaToOperaAndroid');
    }
    map('ChromeAndroidToOperaAndroid');
    // TODO: Remove from `core-js@4`
    if (has(module, 'opera-android')) {
      module.opera_mobile = module['opera-android'];
    }
    map('ChromeAndroidToQuest');
    // TODO: Remove from `core-js@4`
    if (has(module, 'quest')) {
      module.oculus = module.quest;
    }
    map('ChromeAndroidToSamsung');
    map('ChromeAndroidToYandexAndroid');
    if (/^(?:es|esnext)\./.test(key)) {
      map('SafariToBun');
    }
    map('FirefoxToFirefoxAndroid');
    map('SafariToIOS');
    if (!has(module, 'ios') && has(module, 'safari')) {
      module.ios = module.safari;
    }
    map('SafariToPhantom');
    map('HermesToReactNative');

    // Published compat data uses version strings, with '0' for support without a version threshold.
    for (const [engine, version] of Object.entries(module)) {
      if (!version) delete module[engine];
      else module[engine] = version === true ? '0' : String(version);
    }

    scope[key] = sortObjectByKey(module);
  }
}

function write(filename, content) {
  return fs.writeJson(`packages/core-js-compat/${ filename }.json`, content, { spaces: '  ' });
}

const dataWithoutIgnored = { ...data };

for (const ignore of ignored) delete dataWithoutIgnored[ignore];

// A Pages matrix job can check out a different commit from the one that triggered the workflow.
const repository = process.env.GITHUB_REPOSITORY;
const commit = repository && (await $({ quiet: true, nothrow: true })`git rev-parse --verify HEAD`).stdout.trim();
const compatSource = commit ? `https://github.com/${ repository }/blob/${ commit }` : null;

await Promise.all([
  write('data', dataWithoutIgnored),
  write('modules', modules),
  write('external', external),
  // version for compat data tests
  fs.writeFile('tests/compat/compat-data.js', [
    ';(function (global, data, compatSource) {',
    '  global.data = data;',
    '  global.compatSource = compatSource;',
    `})(typeof global != 'undefined' ? global : Function('return this')(), ${ JSON.stringify(data, null, '  ') }, ${ JSON.stringify(compatSource) });`,
  ].join('\n')),
]);

echo(chalk.green('compat data rebuilt'));
