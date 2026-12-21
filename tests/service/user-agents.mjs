import { deepStrictEqual, ok, strictEqual } from 'node:assert/strict';
import createResolver from '../../packages/core-js-service/internals/domain/resolver.js';
import parseUserAgent from '../../packages/core-js-service/internals/infrastructure/ua-bowser.js';
import { compare } from '@core-js/compat/helpers';
import corpus from './user-agents.json' with { type: 'json' };
import service from '../../packages/core-js-service/package.json' with { type: 'json' };

const resolve = createResolver({ parseUserAgent });
const CHROMIUM_TOKEN = /\bChr[0o]me\/(?<version>\d+(?:\.\d+)*)/;

// real strings, kept as a fixture rather than fetched: what each of them resolves to is a fact about
// this code and about bowser, and a change in either has to show up HERE and not in production. the
// row carries where the string came from, because a hand-written user agent proves nothing - an
// invented version pair reads as a finding and is only a typo
ok(corpus.length, 'user-agents-1 #1: empty UA corpus');
// and the terms it was published under: every row is copied from somewhere, so a row that cannot
// name the file, pinned to a commit or a version, and the license beside it has no place here
deepStrictEqual(corpus.filter(({ source, license }) => !/^https:\/\//.test(source) || !/^https:\/\//.test(license))
  .map(row => row.browser), [], 'user-agents-1 #2');

for (const [index, row] of corpus.entries()) {
  const { userAgent } = row;
  const target = resolve({ 'user-agent': userAgent });
  const label = `user-agents-1 #${ index + 3 }: ${ row.browser }`;

  if (row.engine === null) strictEqual(target, null, label);
  else deepStrictEqual(target && { engine: target.engine, version: target.version }, { engine: row.engine, version: row.version }, label);

  // on iOS every browser is WKWebView, whatever it calls itself - and a Mac string is a Mac string,
  // even when an iPad sent it. The baseline is an answer there too, for a string with no version
  // left in it; another engine is not
  if (/\((?:iPad|iPhone|iPod)/.test(userAgent)) {
    ok(target === null || target.engine === 'ios', `user-agents-2 #1: ${ row.browser } answered ${ target?.engine }`);
  }

  // A resolved iOS version cannot exceed either stated OS bound.
  const system = /\((?:iPad|iPhone|iPod)[^)]+?\b(?:CPU OS|iOS|iPhone OS) (?<version>\d+(?:[._]\d+)*)/.exec(userAgent)?.groups.version
    .replaceAll('_', '.');
  const reported = /\bFBSV\/(?<version>\d+(?:\.\d+)*)/.exec(userAgent)?.groups.version
    ?? /\((?:iPad|iPhone)\d+,\d+; iOS (?<version>\d+(?:_\d+)*);/.exec(userAgent)?.groups.version.replaceAll('_', '.');
  const stated = [['18.6', '18.6.2', '18.7'].includes(system) ? undefined : system, reported];

  for (const version of stated) if (target?.engine === 'ios' && version !== undefined) {
    ok(compare(target.version, '<=', version), `user-agents-2 #7: ${ row.browser } answered ${ target.version } over ${ version }`);
  }

  // a Chromium under any name is never answered with more than the Chromium it says it runs
  if (target !== null && (target.engine.startsWith('chrome') || target.engine === 'android' && compare(target.version, '>=', '37'))) {
    const token = CHROMIUM_TOKEN.exec(userAgent)?.groups.version;
    if (token !== undefined) {
      ok(compare(target.version, '<=', token), `user-agents-2 #2: ${ row.browser } answered ${ target.version } over ${ token }`);
    }
  }

  // an engine token outranks the name beside it: nothing but Internet Explorer carries `Trident/`,
  // and what it says is the engine, whatever the browser claims to be
  const trident = /\bTrident\/(?<version>\d\.\d)/.exec(userAgent)?.groups.version;
  const TRIDENT_IE = { '4.0': '8', '5.0': '9', '6.0': '10', '7.0': '11' };

  // compared as versions, not as strings: the parser spells IE 11 `11.0` and the token maps to `11`
  if (trident !== undefined && TRIDENT_IE[trident] !== undefined) {
    strictEqual(target?.engine, 'ie', `user-agents-2 #5: ${ row.browser } on Trident/${ trident }`);
    ok(compare(target.version, '==', TRIDENT_IE[trident]), `user-agents-2 #5: ${ row.browser } answered IE ${ target.version } on Trident/${ trident }`);
  }

  // the second candidate is another row the same visitor could be on: the Chromium a named build
  // runs, or `ios` for a Mac string, which is what an iPad sends. It is never the Chromium of a
  // browser that never ran one
  if (target?.alternate?.engine.startsWith('chrome')) {
    ok(CHROMIUM_TOKEN.test(userAgent), `user-agents-2 #3: ${ row.browser }`);
    ok(!/\bEdge\/\d/.test(userAgent), `user-agents-2 #4: ${ row.browser } is EdgeHTML, which never ran Chromium`);
  }

  // an engine the compat data has no row for is never answered as the browser it claims to be
  // compatible with - Goanna as Firefox, Ladybird as Chrome - but with the baseline
  if (/\b(?:EkiohFlow|Goanna|Ladybird|SeaMonkey|Servo|Waterfox)\/\d/.test(userAgent)) strictEqual(target, null, `user-agents-2 #8: ${ row.browser }`);

  // and a MAC string always carries it, because nothing in the string tells a Mac from an iPad -
  // while a console that reports Safari is a console, and the row for iPhones says nothing about it
  if (target?.engine === 'safari' && /Macintosh/.test(userAgent)) {
    deepStrictEqual(target.alternate, { engine: 'ios', version: '11.1' }, `user-agents-2 #6: ${ row.browser }`);
  }
}

// the answers above are bowser's as much as ours, and a range would let a consumer install a release
// they were never recorded against
ok(/^\d+\.\d+\.\d+$/.test(service.dependencies.bowser), `user-agents-3 #1: bowser is ${ service.dependencies.bowser }`);
