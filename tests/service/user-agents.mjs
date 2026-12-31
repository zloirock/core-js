import { deepStrictEqual, ok, strictEqual } from 'node:assert/strict';
import createResolver from '../../packages/core-js-service/internals/domain/resolver.js';
import parseUserAgent from '../../packages/core-js-service/internals/infrastructure/ua-bowser.js';
import { compare } from '@core-js/compat/helpers';
import corpus from './user-agents.json' with { type: 'json' };
import service from '../../packages/core-js-service/package.json' with { type: 'json' };

const resolve = createResolver({ parseUserAgent });
const CHROMIUM_TOKEN = /\bchr[0o]me\/(?<version>\d+(?:\.\d+)*)/i;

ok(corpus.length, 'user-agents-1 #1: empty UA corpus');
deepStrictEqual(corpus.filter(({ source, license }) => !/^https:\/\//.test(source) || !/^https:\/\//.test(license))
  .map(row => row.browser), [], 'user-agents-1 #2');

const chromiumAlternates = new Set();
let hasGoannaWithGeckoToken = false;
for (const [index, row] of corpus.entries()) {
  const { userAgent } = row;
  const target = resolve({ 'user-agent': userAgent });
  const label = `user-agents-1 #${ index + 3 }: ${ row.browser }`;

  if (row.engine === null) strictEqual(target, null, label);
  else {
    const expected = { engine: row.engine, version: row.version };
    if (row.alternate) expected.alternate = row.alternate;
    deepStrictEqual(target, expected, label);
  }

  if (/\bgoanna\/\d/i.test(userAgent)) {
    strictEqual(target, null, `user-agents-2 #8: ${ row.browser } needs the baseline`);
    if (/\b(?:firefox|gecko)\//i.test(userAgent)) hasGoannaWithGeckoToken = true;
  }

  if (/\((?:iPad|iPhone|iPod)/.test(userAgent)) {
    ok(target === null || target.engine === 'ios', `user-agents-2 #1: ${ row.browser } answered ${ target?.engine }`);
  }

  if (row.frozenOS) strictEqual(target?.engine, 'ios', `user-agents-2 #7: ${ row.browser } needs an iOS target`);
  if (target?.engine === 'ios') {
    // An app can report a newer version than the frozen OS token.
    const reported = /(?:\bFBSV\/|\bDdg\/|; (?:iOS|iPadOS) )(?<version>\d+(?:[._]\d+)*)/.exec(userAgent)?.groups.version;
    const system = /\bOS (?<version>\d+(?:[._]\d+)*)/.exec(userAgent)?.groups.version;
    if (row.frozenOS) {
      strictEqual(system, '18_7', `user-agents-2 #7: ${ row.browser } needs a frozen OS token`);
      ok(reported && compare(reported.replaceAll('_', '.'), '>', system.replaceAll('_', '.')), `user-agents-2 #7: ${ row.browser } needs a newer app version`);
    }
    for (const version of row.frozenOS ? [reported] : [system, reported]) {
      if (version === undefined) continue;
      const bound = version.replaceAll('_', '.');
      ok(compare(target.version, '<=', bound), `user-agents-2 #7: ${ row.browser } answered ${ target.version } over ${ bound }`);
    }
  }

  if (row.engine === 'android' && userAgent.includes('; wv)')) {
    const browser = resolve({ 'user-agent': userAgent.replace('; wv)', ')') });
    strictEqual(browser?.engine, 'chrome-android', `resolver-6: ${ row.browser } without the WebView marker`);
  }

  const chromium = CHROMIUM_TOKEN.exec(userAgent)?.groups.version;
  const primaryChromium = chromium ?? /\bheadlesschrome\/(?<version>\d+(?:\.\d+)*)/i.exec(userAgent)?.groups.version;
  if (primaryChromium !== undefined && (target?.engine.startsWith('chrome') || target?.engine === 'android')) {
    ok(compare(target.version, '<=', primaryChromium), `user-agents-2 #2: ${ row.browser } answered ${ target.version } over ${ primaryChromium }`);
  }

  if (/\bMSIE 7\.0;.*\bTrident\/7\.0\b/.test(userAgent)) {
    strictEqual(target?.engine, 'ie', `user-agents-2 #5: ${ row.browser }`);
    ok(compare(target.version, '==', '11'), `user-agents-2 #5: ${ row.browser } answered IE ${ target.version }`);
  }

  if (target?.alternate?.engine.startsWith('chrome')) {
    chromiumAlternates.add(target.alternate.engine);
    ok(chromium !== undefined && compare(target.alternate.version, '<=', chromium), `user-agents-2 #3: ${ row.browser }`);
    ok(!/\bEdge\/\d/.test(userAgent), `user-agents-2 #4: ${ row.browser } is EdgeHTML, which never ran Chromium`);
  }

  // An iPad can send a desktop Safari user agent.
  if (target?.engine === 'safari' && /Macintosh/.test(userAgent)) {
    strictEqual(target.alternate?.engine, 'ios', `user-agents-2 #6: ${ row.browser }`);
  }
}

ok(hasGoannaWithGeckoToken, 'user-agents-2 #8: no Goanna UA claiming Firefox or Gecko');
deepStrictEqual(chromiumAlternates, new Set(['chrome', 'chrome-android']), 'user-agents-2 #9');

// A Bowser update needs a fresh run against this corpus.
ok(/^\d+\.\d+\.\d+$/.test(service.dependencies.bowser), `user-agents-3 #1: bowser is ${ service.dependencies.bowser }`);
