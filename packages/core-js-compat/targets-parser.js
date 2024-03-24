'use strict';
const browserslist = require('browserslist');
const { compare } = require('./helpers');
const external = require('./external');

const { entries, hasOwn } = Object;
const { isArray } = Array;

const aliases = new Map([
  ['and_chr', 'chrome_mobile'],
  ['chrome-android', 'chrome_mobile'],
  ['and_ff', 'firefox_mobile'],
  ['firefox-android', 'firefox_mobile'],
  ['ie_mob', 'ie'],
  ['ios_saf', 'ios'],
  ['oculus', 'quest'],
  ['op_mob', 'opera_mobile'],
  ['opera-android', 'opera_mobile'],
  ['react', 'react_native'],
  ['react-native', 'react_native'],
  ['reactnative', 'react_native'],
  ['ya_android', 'yandex-android'],
]);

const validTargets = new Set([
  'android',
  'bun',
  'chrome',
  'chrome_mobile',
  'cloudflare',
  'deno',
  'edge',
  'electron',
  'firefox',
  'firefox_mobile',
  'gas',
  'hermes',
  'ie',
  'ios',
  'ladybird',
  'node',
  'opera',
  'opera_mobile',
  'quest',
  'react_native',
  'rhino',
  'safari',
  'samsung',
  'yandex-android',
]);

function toLowerKeys(object) {
  return entries(object).reduce((accumulator, [key, value]) => {
    accumulator[key.toLowerCase()] = value;
    return accumulator;
  }, {});
}

module.exports = function (targets) {
  const { browsers, esmodules, node, ...rest } = (typeof targets != 'object' || isArray(targets))
    ? { browsers: targets } : toLowerKeys(targets);

  const list = entries(rest);

  const normalizedESModules = esmodules === 'intersect' ? 'intersect' : !!esmodules;

  if (browsers && normalizedESModules !== true) {
    if (typeof browsers == 'string' || isArray(browsers)) {
      list.push(...browserslist(browsers, { mobileToDesktop: true }).map(it => it.split(' ')));
    } else {
      list.push(...entries(toLowerKeys(browsers)));
    }
  }

  if (normalizedESModules === true) {
    list.push(...entries(external.modules));
  }

  if (node || node === 0) {
    list.push(['node', node === 'current' ? process.versions.node : node]);
  }

  const normalized = list.map(([engine, version]) => {
    if (hasOwn(browserslist.aliases, engine)) {
      engine = browserslist.aliases[engine];
    }
    if (aliases.has(engine)) {
      engine = aliases.get(engine);
    }
    return [engine, String(version)];
  }).filter(([engine]) => {
    return validTargets.has(engine);
  }).sort(([a], [b]) => {
    return a < b ? -1 : a > b ? 1 : 0;
  });

  const reduced = new Map();

  for (const [engine, value] of normalized) {
    // Treat TP and latest as newer than known numeric releases.
    const version = /^(?:latest|tp)$/i.test(value) ? '999999999' : value;
    if (!/\d/.test(version)) {
      throw new RangeError(`Invalid version "${ version }" for "${ engine }"`);
    }
    if (!reduced.has(engine) || compare(version, '<=', reduced.get(engine))) {
      reduced.set(engine, version);
    }
  }

  if (normalizedESModules === 'intersect') {
    const modulesData = external.modules;
    for (const [engine, version] of reduced) {
      if (hasOwn(modulesData, engine)) {
        if (compare(modulesData[engine], '>', version)) {
          reduced.set(engine, modulesData[engine]);
        }
      } else {
        reduced.delete(engine);
      }
    }
  }

  return reduced;
};
