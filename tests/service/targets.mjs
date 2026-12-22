import { deepStrictEqual, strictEqual } from 'node:assert/strict';
import compatData from '@core-js/compat/data' with { type: 'json' };
import { RESOLVABLE_ENGINES } from '../../packages/core-js-service/internals/domain/resolver.js';
import collectTargets from '../../packages/core-js-service/internals/domain/targets.js';

const data = {
  'es.a': { chrome: '80', safari: '14.1', node: '16', cloudflare: '0', gas: '0' },
  'es.b': { chrome: '95', safari: '15.4' },
  'es.c': { chrome: '110' },
};

function collect(options) {
  const warned = [];
  const result = collectTargets({ data, warn: (condition, message) => warned.push([condition, message]), ...options });
  return { ...result, warned };
}

const all = collect({});

// no declaration: the lower bound is the floor of core-js itself, so every threshold is an entry
deepStrictEqual(all.list.map(it => `${ it.engine } ${ it.version }`), [
  'chrome 80',
  'chrome 95',
  'chrome 110',
  'safari 14.1',
  'safari 15.4',
], 'targets-1 #16');
// node is in the fixture data and must not be in the plan: it never asks us for a page
strictEqual(all.range, null, 'targets-1 #17');

// Classify new compat engines before they can silently narrow the baseline.
const unrecognized = new Set(collect({ data: compatData }).list.map(it => it.engine)).difference(RESOLVABLE_ENGINES);
deepStrictEqual(unrecognized, new Set(['ladybird', 'yandex-android']), 'targets-1 #21');

// an engine of the declaration does not disappear without a word. one key dropped out of several
// sends its visitors to the baseline; every key dropped leaves an empty declaration, which compat
// reads as "everything"
const declared = collect({ declaredTargets: { chrome: '90', wkwebview: '5', node: '20' } });

deepStrictEqual(declared.range, { chrome: '90' }, 'targets-1 #9');
deepStrictEqual(declared.list.map(it => `${ it.engine } ${ it.version }`), ['chrome 90', 'chrome 95', 'chrome 110'], 'targets-1 #1');
deepStrictEqual(declared.warned.map(([condition]) => condition), ['targets:unknown:wkwebview', 'targets:server:node'], 'targets-1 #2');
for (const engine of ['cloudflare', 'gas']) {
  const server = collect({ declaredTargets: { [engine]: 'latest' } });
  deepStrictEqual(server.range, {}, `targets-1 #18: ${ engine }`);
  deepStrictEqual(server.warned.map(([key]) => key), [`targets:server:${ engine }`, 'targets:empty'], `targets-1 #19: ${ engine }`);
  const mixed = collect({ declaredTargets: { [engine]: 'latest', chrome: '90' } });
  deepStrictEqual(mixed.range, { chrome: '90' }, `targets-1 #20: ${ engine }`);
}

const nested = collect({ declaredTargets: { browsers: { chrome: '90', wkwebview: '5', node: '20' } } });
deepStrictEqual(nested, declared, 'targets-1 #11');
const modules = collect({ declaredTargets: { esmodules: true } });
deepStrictEqual(collect({ declaredTargets: { ESModules: true } }), modules, 'targets-1 #12');
deepStrictEqual(modules.warned, [], 'targets-1 #22: implicit server engines do not trigger warnings');
strictEqual(Object.hasOwn(modules.range, 'cloudflare'), false, 'targets-1 #23');
strictEqual(Object.hasOwn(modules.range, 'chrome'), true, 'targets-1 #24');
const explicit = collect({ declaredTargets: { ESModules: true, Cloudflare: 'latest', node: '20' } });
deepStrictEqual(explicit.warned.map(([key]) => key), ['targets:server:cloudflare', 'targets:server:node'], 'targets-1 #25');
const intersect = collect({ declaredTargets: { esmodules: 'intersect', browsers: 'node 18, chrome 90' } });
deepStrictEqual(intersect.warned.map(([key]) => key), ['targets:server:node'], 'targets-1 #26');
deepStrictEqual(collect({ declaredTargets: { chrome: '90', ConfigPath: '.' } }).warned.map(([condition]) => condition), ['targets:unknown:ConfigPath'], 'targets-1 #13');

// the same failure seen whole: the dropped keys are reported one by one, but a declaration from
// which NOTHING survived reports as nothing at all - the plan comes out empty and the service
// quietly stops doing the one thing it is for
const nothing = collect({ declaredTargets: { wkwebview: '5' } });

deepStrictEqual(nothing.range, {}, 'targets-1 #10');
deepStrictEqual(nothing.list, [], 'targets-1 #4');
deepStrictEqual(nothing.warned.map(([condition]) => condition), ['targets:unknown:wkwebview', 'targets:empty'], 'targets-1 #5');
deepStrictEqual(collect({ declaredTargets: {} }).warned.map(([condition]) => condition), ['targets:empty'], 'targets-1 #6');
deepStrictEqual(all.warned, [], 'targets-1 #7');

// shares are folded onto the entries by the same nearest-lower rule the matcher uses, so that the
// warm-up order matches real traffic. taken per threshold instead, most of them read zero
const shares = collect({
  shares: engine => engine === 'chrome' ? [['80', 1], ['94', 2], ['95', 4], ['120', 8], ['79', 16]] : [],
});

deepStrictEqual(shares.list.filter(it => it.engine === 'chrome').map(it => [it.version, it.share]), [['80', 3], ['95', 4], ['110', 8]], 'target-3 #9');
