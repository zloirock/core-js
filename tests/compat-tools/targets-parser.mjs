import { deepEqual, doesNotThrow, throws } from 'node:assert/strict';
import targetsParser from '@core-js/compat/targets-parser.js';

deepEqual(targetsParser('ie 11, chrome 56, ios 12.2'), new Map([
  ['chrome', '56'],
  ['ie', '11'],
  ['ios', '12.2-12.5'],
]), 'browserslist');

const configPath = await fs.mkdtemp(path.join(os.tmpdir(), 'core-js-compat-stats-'));
try {
  await fs.writeFile(path.join(configPath, 'browserslist-stats.json'), JSON.stringify({ chrome: { 110: 90 } }));
  deepEqual(targetsParser({ browsers: '> 1% in my stats', configPath }), new Map([['chrome', '110']]),
    'explicit query uses statistics from configPath');

  const projects = [['first', 'chrome', '110'], ['second', 'firefox', '100']];
  const query = 'extends browserslist-config-fixture';
  for (const [project, engine, version] of projects) {
    const directory = path.join(configPath, project);
    await fs.outputJson(path.join(directory, 'node_modules/browserslist-config-fixture/index.json'), [`${ engine } ${ version }`]);
    await fs.writeFile(path.join(directory, '.browserslistrc'), query);
  }
  const cwd = process.cwd();
  try {
    for (const [project, engine, version] of projects) {
      process.chdir(path.join(configPath, project));
      deepEqual(targetsParser(''), new Map(), 'an empty query selects no browsers even with a project config');
      for (const browsers of [query, undefined]) {
        deepEqual(targetsParser({ browsers, configPath: '.' }), new Map([[engine, version]]),
          `relative configPath resolves the shared config from ${ project }`);
      }
    }
  } finally {
    process.chdir(cwd);
  }
} finally {
  await fs.remove(configPath);
}

deepEqual(targetsParser('and_chr >= 80, and_ff >= 68, Android >= 5'), new Map([
  ['android', '37'],
  ['chrome-android', '80'],
  ['firefox-android', '68'],
]), 'mobile browserslist ranges');

deepEqual(targetsParser(['android 100', 'and_chr 100', 'and_ff 100']), new Map([
  ['android', '100'],
  ['chrome-android', '100'],
  ['firefox-android', '100'],
]), 'exact mobile browserslist versions');

deepEqual(targetsParser('Android >= 4.4'), new Map([
  ['android', '4.4'],
]), 'legacy Android browserslist range');

deepEqual(targetsParser({ browsers: 'Android >= 5, ios >= 10', chrome: 80 }), new Map([
  ['android', '37'],
  ['chrome', '80'],
  ['ios', '10.0-10.2'],
]), 'mobile browserslist ranges mixed with explicit targets');

deepEqual(targetsParser('baseline 2022 or not and_chr <= 999 or not and_ff <= 999 or ios 15.3 or ie 11'), new Map([
  ['chrome', '108'],
  ['edge', '108'],
  ['firefox', '108'],
  ['ie', '11'],
  ['ios', '15.2-15.3'],
  ['safari', '16.0'],
]), 'browserslist with baseline');

deepEqual(targetsParser({
  ie: 11,
  chrome: 56,
  ios: '12.2',
}), new Map([
  ['chrome', '56'],
  ['ie', '11'],
  ['ios', '12.2'],
]), 'targets object');

deepEqual(targetsParser({ browsers: 'ie 11, chrome 56, ios_saf 12.2' }), new Map([
  ['chrome', '56'],
  ['ie', '11'],
  ['ios', '12.2-12.5'],
]), 'targets.browsers');

deepEqual(targetsParser({ Chrome: 50, IOS_SAF: '12.2' }), new Map([
  ['chrome', '50'],
  ['ios', '12.2'],
]), 'engine names are case-insensitive');

deepEqual(targetsParser({ browsers: { Chrome: 50, IOS_SAF: '12.2' } }), new Map([
  ['chrome', '50'],
  ['ios', '12.2'],
]), 'engine names in a targets.browsers object are case-insensitive');

deepEqual(targetsParser({ esmodules: true }), new Map([
  ['android', '61'],
  ['bun', '0.1.1'],
  ['chrome', '61'],
  ['chrome-android', '61'],
  ['cloudflare', '0'],
  ['deno', '1.0'],
  ['edge', '16'],
  ['electron', '2.0'],
  ['firefox', '60'],
  ['firefox-android', '60'],
  ['ios', '10.3'],
  ['ladybird', '2026.47.7'],
  ['node', '13.2'],
  ['opera', '48'],
  ['opera-android', '45'],
  ['quest', '4.0'],
  ['safari', '10.1'],
  ['samsung', '8.0'],
  ['yandex-android', '17.10'],
]), 'targets.esmodules');

deepEqual(targetsParser({ node: 'current' }), new Map([
  ['node', process.versions.node],
]), 'targets.node: current');

deepEqual(targetsParser({ node: '14.0' }), new Map([
  ['node', '14.0'],
]), 'targets.node: version');

deepEqual(targetsParser({ node: 0 }), new Map([
  ['node', '0'],
]), 'targets.node: numeric zero');

deepEqual(targetsParser({ node: process.version, electron: 30, browsers: { electron: 'V28.0.0' } }), new Map([
  ['electron', 'V28.0.0'],
  ['node', process.version],
]), 'v-prefixed target versions are compared numerically and retain their prefix');

deepEqual(targetsParser({
  ie_mob: 11,
  chromeandroid: 56,
  and_ff: 60,
  ios_saf: '12.2',
  op_mob: 40,
  op_mini: 1,
  react: '0.70',
  random: 42,
}), new Map([
  ['chrome-android', '56'],
  ['firefox-android', '60'],
  ['ie', '11'],
  ['ios', '12.2'],
  ['opera-android', '40'],
  ['react-native', '0.70'],
]), 'normalization');

deepEqual(targetsParser({
  esmodules: true,
  node: '12.0',
  browsers: 'edge 13, safari 5.1, ios 13',
  android: '4.2',
  chrome: 77,
  electron: 1,
  ie: 8,
  samsung: 4,
  ie_mob: 11,
  chromeandroid: 56,
  and_ff: 65,
  ios_saf: '12.2',
  op_mob: 40,
  'react-native': '0.70',
  random: 42,
}), new Map([
  ['android', '4.2'],
  ['bun', '0.1.1'],
  ['chrome', '61'],
  ['chrome-android', '56'],
  ['cloudflare', '0'],
  ['deno', '1.0'],
  ['edge', '16'],
  ['electron', '1'],
  ['firefox', '60'],
  ['firefox-android', '60'],
  ['ie', '8'],
  ['ios', '10.3'],
  ['ladybird', '2026.47.7'],
  ['node', '12.0'],
  ['opera', '48'],
  ['opera-android', '40'],
  ['quest', '4.0'],
  ['react-native', '0.70'],
  ['safari', '10.1'],
  ['samsung', '4'],
  ['yandex-android', '17.10'],
]), 'mixed');

deepEqual(targetsParser({
  esmodules: 'intersect',
  browsers: 'ie 11, chrome 56',
  chrome: 77,
}), new Map([
  ['chrome', '61'],
]), 'targets.esmodules: intersect, ie removed, chrome raised to esmodules minimum');

deepEqual(targetsParser({
  esmodules: 'intersect',
  browsers: 'chrome 56, firefox 50, safari 10',
  electron: '1.8',
}), new Map([
  ['chrome', '61'],
  ['electron', '2.0'],
  ['firefox', '60'],
  ['safari', '10.1'],
]), 'targets.esmodules: intersect, versions raised to esmodules minimum');

deepEqual(targetsParser({
  esmodules: 'intersect',
  browsers: 'chrome 80, firefox 70',
  electron: 20,
}), new Map([
  ['chrome', '80'],
  ['electron', '20'],
  ['firefox', '70'],
]), 'targets.esmodules: intersect, versions above esmodules minimum unchanged');

for (const targets of [
  'safari TP',
  'safari TP, op_mini all',
  { safari: 'tp' },
  { safari: 'LATEST' },
  { browsers: { safari: 'latest' } },
  { esmodules: 'intersect', browsers: 'safari TP' },
]) {
  deepEqual(targetsParser(targets), new Map([
    ['safari', '999999999'],
  ]), `latest Safari version: ${ JSON.stringify(targets) }`);
}

deepEqual(targetsParser({ chrome: 'latest', hermes: 'latest', safari: 'TP', ios_saf: '15.4' }), new Map([
  ['chrome', '999999999'],
  ['hermes', '999999999'],
  ['ios', '15.4'],
  ['safari', '999999999'],
]), 'latest versions mixed with numeric versions and aliases');

for (const targets of [
  { safari: 'TP', browsers: { safari: '15' } },
  { safari: '15', browsers: { safari: 'TP' } },
]) {
  deepEqual(targetsParser(targets), new Map([
    ['safari', '15'],
  ]), 'numeric minimum is preserved alongside TP');
}

deepEqual(targetsParser('supports es6-module').get('safari'), '10.1', 'supports query preserves the Safari minimum');
doesNotThrow(() => targetsParser('unreleased versions'), 'unreleased versions including Safari TP');

for (const [targets, engine, version] of [
  [{ safari: 'no!' }, 'safari', 'no!'],
  [{ browsers: { ios_saf: 'beta' } }, 'ios', 'beta'],
  [{ node: true }, 'node', 'true'],
  [{ browsers: { node: 'current' } }, 'node', 'current'],
]) {
  throws(() => targetsParser(targets), {
    name: 'RangeError',
    message: new RegExp(`^Invalid version "${ version }" for "${ engine }"`),
  }, 'invalid version identifies the engine and value');
}

deepEqual(targetsParser({ 'yandex-android': '26.8' }), new Map([
  ['yandex-android', '26.8'],
]), 'yandex-android target');

deepEqual(targetsParser({ ya_android: '26.11' }), new Map([
  ['yandex-android', '26.11'],
]), 'ya_android alias');

deepEqual(targetsParser({ cloudflare: 'latest', esmodules: 'intersect' }), new Map([
  ['cloudflare', '999999999'],
]), 'Cloudflare Workers target with esmodules intersect');

deepEqual(targetsParser({ gas: 'latest' }), new Map([
  ['gas', '999999999'],
]), 'Google Apps Script target');

deepEqual(targetsParser({ gas: 'latest', chrome: 100, esmodules: 'intersect' }), new Map([
  ['chrome', '100'],
]), 'esmodules intersect excludes Google Apps Script');

deepEqual(targetsParser({ ladybird: '2026.47.7' }), new Map([
  ['ladybird', '2026.47.7'],
]), 'ladybird target');

deepEqual(targetsParser({ esmodules: 'intersect', ladybird: '2026.48.2' }), new Map([
  ['ladybird', '2026.48.2'],
]), 'ladybird target with esmodules intersect');

deepEqual(targetsParser({ esmodules: 'intersect', ladybird: '2026.47.0' }), new Map([
  ['ladybird', '2026.47.7'],
]), 'ladybird target raised to esmodules minimum');

// every alias is resolved to the engine it stands for, at the top level and in `browsers`, in any letter case
for (const [alias, engine] of [
  ['and_chr', 'chrome-android'],
  ['and_ff', 'firefox-android'],
  ['chromeandroid', 'chrome-android'],
  ['explorer', 'ie'],
  ['explorermobile', 'ie'],
  ['ff', 'firefox'],
  ['firefoxandroid', 'firefox-android'],
  ['fx', 'firefox'],
  ['ie_mob', 'ie'],
  ['ios_saf', 'ios'],
  ['oculus', 'quest'],
  ['op_mob', 'opera-android'],
  ['opera_mobile', 'opera-android'],
  ['operamobile', 'opera-android'],
  ['react', 'react-native'],
  ['reactnative', 'react-native'],
  ['ya_android', 'yandex-android'],
]) {
  const expected = new Map([[engine, '100']]);
  deepEqual(targetsParser({ [alias]: 100 }), expected, `${ alias } alias`);
  deepEqual(targetsParser({ browsers: { [alias]: 100 } }), expected, `${ alias } alias in browsers`);
  deepEqual(targetsParser({ [alias.toUpperCase()]: 100 }), expected, `${ alias } alias in upper case`);
  deepEqual(targetsParser({ [alias]: 100, [engine]: 90 }), new Map([[engine, '90']]), `${ alias } alias with its engine`);
}

// names that Browserslist knows and the compat data does not track are dropped
for (const name of ['and_qq', 'and_uc', 'baidu', 'bb', 'blackberry', 'kaios', 'op_mini', 'operamini', 'qqandroid', 'ucandroid']) {
  deepEqual(targetsParser({ [name]: 100, chrome: 100 }), new Map([['chrome', '100']]), `${ name } is dropped`);
}

// "latest" / Safari Technology Preview keywords map to a sentinel above any real version
deepEqual(targetsParser({ safari: 'TP' }), new Map([
  ['safari', '999999999'],
]), 'safari: TP -> latest sentinel');

deepEqual(targetsParser({ safari: 'tp' }), new Map([
  ['safari', '999999999'],
]), 'safari: tp (lowercase) -> latest sentinel');

deepEqual(targetsParser({ safari: 'latest' }), new Map([
  ['safari', '999999999'],
]), 'safari: latest -> latest sentinel');

deepEqual(targetsParser({ chrome: 'LATEST' }), new Map([
  ['chrome', '999999999'],
]), 'chrome: LATEST (uppercase) -> latest sentinel');

deepEqual(targetsParser('safari TP'), new Map([
  ['safari', '999999999'],
]), 'browserslist query "safari TP" -> latest sentinel');

deepEqual(targetsParser({ safari: 'TP', ie: 11 }), new Map([
  ['ie', '11'],
  ['safari', '999999999'],
]), 'mixed: TP coexists with numeric versions');

// Hermes versions are dates, the sentinel has to stay above them
deepEqual(targetsParser({ hermes: 'latest', browsers: { hermes: '260318099.0.0' } }), new Map([
  ['hermes', '260318099.0.0'],
]), 'hermes: latest is above date-based versions');

throws(() => targetsParser({ safari: 'no!' }), {
  name: 'RangeError',
  message: /Invalid version "no!" for "safari"/,
}, 'unknown non-numeric version -> clear error');

throws(() => targetsParser({ chrome: 'beta' }), {
  name: 'RangeError',
  message: /Invalid version "beta" for "chrome"/,
}, 'unknown non-numeric version on different engine -> clear error');

const TRACKED_ENGINES = new Set([
  'android',
  'bun',
  'chrome',
  'chrome-android',
  'cloudflare',
  'deno',
  'edge',
  'electron',
  'firefox',
  'firefox-android',
  'gas',
  'hermes',
  'ie',
  'ios',
  'ladybird',
  'node',
  'opera',
  'opera-android',
  'quest',
  'react-native',
  'rhino',
  'safari',
  'samsung',
  'yandex-android',
]);

// browserslist queries that include engines we don't track must not throw on their
// non-numeric versions (e.g. `op_mini all`); they should be silently filtered
const defaults = targetsParser('defaults');
if (!(defaults instanceof Map)) throw new Error('targetsParser("defaults") should return a Map');
for (const [engine] of defaults) {
  if (!TRACKED_ENGINES.has(engine)) throw new Error(`targetsParser("defaults") returned untracked engine ${ engine }`);
}

throws(() => targetsParser({ safari: 'no!', op_mini: 'all' }), {
  name: 'RangeError',
  message: /Invalid version "no!" for "safari"/,
}, 'untracked engine filtered, but tracked engine still validated');

echo(chalk.green('targets parser tested'));
