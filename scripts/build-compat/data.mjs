/* https://github.com/import-js/eslint-plugin-import/issues/2181 */
import { dataWithIgnored as data, ignored, modules } from 'core-js-compat/src/data.mjs';
import external from 'core-js-compat/src/external.mjs';
import mappings from 'core-js-compat/src/mapping.mjs';
import helpers from 'core-js-compat/helpers.js';

const { compare, has, semver, sortObjectByKey } = helpers;

for (const scope of [data, external]) {
  for (const [key, module] of Object.entries(scope)) {
    const { chrome, ie } = module;

    function map(mappingKey) {
      const [engine, targetKey] = mappingKey.split('To')
        .map(it => it.replace(/(?<lower>[a-z])(?<upper>[A-Z])/, '$<lower>-$<upper>').toLowerCase());
      const version = module[engine];
      if (!version || has(module, targetKey)) return;
      const mapping = mappings[mappingKey];
      if (typeof mapping == 'function') {
        return module[targetKey] = String(mapping(version));
      }
      const source = semver(version);
      for (const [from, to] of mapping) {
        if (compare(source, '<=', from)) {
          return module[targetKey] = String(to);
        }
      }
    }

    if (/^(?:es|esnext)\./.test(key)) {
      map('ChromeToDeno');
      map('ChromeToNode');
    }
    // Edge 79+ and Opera 15+ are Chromium: a version of the EdgeHTML / Presto lineage holds there
    // only while Chrome does not need a later one
    if (!has(module, 'edge')) {
      if (ie && chrome <= 79) {
        module.edge = '12';
      } else if (chrome) {
        module.edge = String(Math.max(chrome, 79));
      }
    }
    map('ChromeToElectron');
    if (chrome && module.opera < 15 && mappings.ChromeToOpera(chrome) > 15) {
      module.opera = String(mappings.ChromeToOpera(chrome));
    }
    map('ChromeToOpera');
    map('ChromeToChromeAndroid');
    map('ChromeToAndroid');
    if (!has(module, 'android') && module['chrome-android']) {
      // https://github.com/mdn/browser-compat-data/blob/main/docs/matching-browser-releases/README.md#version-numbers-for-features-in-android-webview
      module.android = String(Math.max(module['chrome-android'], 37));
    }
    if (!has(module, 'opera-android') && module.opera <= 42) {
      // Opera for Android 15 - 42 match desktop Opera versions, but Opera for Android 14
      // has no desktop counterpart: it's Chromium 26, older than the first Chromium-based Opera 15
      module['opera-android'] = module.opera === '15' && module['chrome-android'] <= 26 ? '14' : module.opera;
    } else {
      map('ChromeAndroidToOperaAndroid');
    }
    // TODO: Remove from `core-js@4`
    if (has(module, 'opera-android')) {
      module.opera_mobile = module['opera-android'];
    }
    map('ChromeAndroidToQuest');
    if (!has(module, 'quest') && module['chrome-android'] >= 143) {
      module.quest = String(Math.ceil(module['chrome-android'] / 2) * 2);
    }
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

    for (const [engine, version] of Object.entries(module)) {
      if (!version) delete module[engine];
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
