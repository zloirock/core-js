import semver from 'semver';
import mapping from '../packages/core-js-compat/src/mapping.mjs';

const { coerce, cmp } = semver;
let updated = true;

async function get(path, type = 'json') {
  const result = await fetch(path);
  if (!result.ok) throw new Error(`${ path }: ${ result.status }`);
  return result[type]();
}

async function getDenoChromeVersion() {
  // Deno can update V8 in a patch release, which MDN doesn't track.
  const tag = (await get('https://dl.deno.land/release-latest.txt', 'text')).trim();
  const lock = await get(`https://raw.githubusercontent.com/denoland/deno/${ tag }/Cargo.lock`, 'text');
  // The v8 crate uses the Chromium major version.
  const match = /^name = "v8"\nversion = "(?<major>[1-9]\d*)\./m.exec(lock);
  if (!match) throw new Error(`Missing v8 version in Deno ${ tag } Cargo.lock`);
  return Number(match.groups.major);
}

async function getCloudflareChromeVersion() {
  const { version } = await get('https://registry.npmjs.org/workerd/latest');
  const deps = await get(`https://raw.githubusercontent.com/cloudflare/workerd/v${ version }/build/deps/v8.MODULE.bazel`, 'text');
  const match = /^VERSION = "(?<v8>\d+\.\d+(?:\.\d+)*)"/m.exec(deps);
  if (!match) throw new Error(`Missing V8 version in workerd ${ version }`);
  return modernV8ToChrome(match.groups.v8);
}

async function getFromMDN(name, branch = 'mdn/browser-compat-data/main') {
  const {
    // eslint-disable-next-line unicorn/no-unreadable-object-destructuring -- ok
    browsers: { [name]: { releases } },
  } = await get(`https://raw.githubusercontent.com/${ branch }/browsers/${ name }.json`);
  return releases;
}

function getLatest(releases) {
  const version = Object.keys(releases).reduce((a, b) => {
    return releases[b].engine_version && cmp(coerce(b), '>', coerce(a)) ? b : a;
  });
  return { engine: releases[version].engine_version, version };
}

async function getLatestFromMDN(name, branch) {
  return getLatest(await getFromMDN(name, branch));
}

async function getLatestFromBaselineBrowserMapping(name) {
  const {
    [name]: releases,
  } = await get('https://web-platform-dx.github.io/baseline-browser-mapping/with_downstream/all_versions_object.json');
  return getLatest(releases);
}

function modernV8ToChrome(string) {
  const version = coerce(string);
  return version.major * 10 + version.minor;
}

function latest(array) {
  return array.at(-1);
}

function assert(condition, engine) {
  if (!condition) {
    updated = false;
    echo(chalk.red(`${ chalk.cyan(engine) } mapping should be updated`));
  }
}

const [
  node,
  electron,
  deno,
  cloudflare,
  oculus,
  opera,
  operaAndroid,
  safari,
  ios,
  samsung,
  yandexAndroid,
] = await Promise.all([
  get('https://nodejs.org/dist/index.json'),
  get('https://releases.electronjs.org/releases.json'),
  getDenoChromeVersion(),
  getCloudflareChromeVersion(),
  getLatestFromMDN('oculus'),
  getLatestFromMDN('opera'),
  getLatestFromMDN('opera_android'),
  getFromMDN('safari'),
  getLatestFromMDN('safari_ios'),
  getLatestFromMDN('samsunginternet_android'),
  getLatestFromBaselineBrowserMapping('ya_android'),
]);

assert(modernV8ToChrome(node.find(({ v8 }) => v8).v8) <= latest(mapping.ChromeToNode)[0], 'NodeJS');
assert(electron.length && electron.every(({ chrome }) => coerce(chrome).major <= latest(mapping.ChromeToElectron)[0]), 'Electron');
assert(deno <= latest(mapping.ChromeToDeno)[0], 'Deno');
assert(cloudflare <= latest(mapping.ChromeToCloudflare)[0], 'Cloudflare Workers');
assert(oculus.engine <= latest(mapping.ChromeAndroidToQuest)[0], 'Meta Quest');
assert(opera.version === String(mapping.ChromeToOpera(opera.engine)), 'Opera');
assert(operaAndroid.engine <= latest(mapping.ChromeAndroidToOperaAndroid)[0], 'Opera for Android');
assert(safari[ios.version]?.engine_version === ios.engine, 'iOS Safari');
assert(samsung.engine <= latest(mapping.ChromeAndroidToSamsung)[0], 'Samsung Internet');
assert(yandexAndroid.engine <= latest(mapping.ChromeAndroidToYandexAndroid)[0], 'Yandex Browser for Android');

if (updated) echo(chalk.green('updates of compat data mapping not required'));
