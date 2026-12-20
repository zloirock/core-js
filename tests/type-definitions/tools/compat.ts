import compat, { builtInDefinitions, knownBuiltInReturnTypes } from '@core-js/compat';
import compat2 from '@core-js/compat/compat.js';
import getEntriesListForTargetVersion from '@core-js/compat/get-entries-list-for-target-version.js';
import getModulesListForTargetVersion from '@core-js/compat/get-modules-list-for-target-version.js';

const nonWritableValueGlobals: readonly string[] = compat.knownBuiltInReturnTypes.nonWritableValueGlobals;
const nonWritableValueGlobal: string = knownBuiltInReturnTypes.nonWritableValueGlobals[0];
const staticNamespace: string | undefined = builtInDefinitions.statics.RangeError.isError.namespace;
const from = knownBuiltInReturnTypes.staticMethods.Array.from;
if (typeof from !== 'string') {
  const usesReceiver: true | undefined = from.usesReceiver;
  // @ts-expect-error
  from.usesReceiver = false;
}
// @ts-expect-error
const invalidStaticNamespace: number = compat.builtInDefinitions.statics.RangeError.isError.namespace;
const clone = knownBuiltInReturnTypes.globalMethods.structuredClone;
const parse = knownBuiltInReturnTypes.staticMethods.JSON.parse;
if (typeof clone !== 'string') {
  // @ts-expect-error a callable global may have no known return type
  const result: string = clone.type;
}
if (typeof parse !== 'string') {
  // @ts-expect-error a callable static method may have no known return type
  const result: string = parse.type;
}
const forEach = knownBuiltInReturnTypes.instanceMethods.Map.forEach;
if (typeof forEach !== 'string') {
  const index: number | undefined = forEach.callbackReceiverArgument;
  // @ts-expect-error
  forEach.callbackReceiverArgument = 0;
}
const sort = compat.knownBuiltInReturnTypes.instanceMethods.TypedArray.sort;
if (typeof sort !== 'string') {
  const mutation: true | 'existing' | undefined = sort.mutatesElements;
  const result: string | undefined = sort.type;
}

// @ts-expect-error
compat.knownBuiltInReturnTypes.nonWritableValueGlobals.push('Map');
// @ts-expect-error
knownBuiltInReturnTypes.nonWritableValueGlobals[0] = 'Map';
// @ts-expect-error
const invalidValueGlobal: number = nonWritableValueGlobals[0];

getEntriesListForTargetVersion('3.0');
compat.getEntriesListForTargetVersion('3.0');

getModulesListForTargetVersion('3.0');
compat.getModulesListForTargetVersion('3.0');

// @ts-expect-error
getEntriesListForTargetVersion(123);
// @ts-expect-error
compat.getEntriesListForTargetVersion(123);
// @ts-expect-error
getModulesListForTargetVersion({ version: true });
// @ts-expect-error
compat.getModulesListForTargetVersion({ version: true });

compat.data['es.array.push'].android;
compat.data['es.array.push'].firefox;
compat.data['es.array.push'].cloudflare;
compat.data['es.array.push'].gas;
compat.data['es.array.push'].ladybird;

// @ts-expect-error
compat.entries['es.array.map'][0] = 'not-a-module';
// @ts-expect-error
compat.data['es.array.map']['notATarget'];
// @ts-expect-error
compat.data['es.array.map'].and_chr;

if (typeof compat.modules[0] !== 'string') {
  console.error('Invalid');
}

if (!compat.entries['core-js'].includes('es.array.from')) {
  console.error('Invalid');
}

compat();
compat({});
compat({ modules: 'core-js/actual' });
compat({ modules: 'es.array.push' });
compat({ modules: /^es\.array\./ });
compat({ modules: ['core-js/actual', /^es\.array\./] });
compat({ exclude: 'core-js/actual' });
compat({ exclude: 'es.array.push' });
compat({ exclude: /^es\.array\./ });
compat({ exclude: ['core-js/actual', /^es\.array\./] });
compat({ modules: null });
compat({ modules: undefined, exclude: undefined });
compat({ exclude: null });
compat({ modules: 'core-js/actual', exclude: /^es\.array\./ });
compat({ targets: '> 1%' });
compat({ targets: ['defaults', 'last 5 versions'] });
compat({ targets: { esmodules: true, node: 'current', browsers: ['> 1%'] } });
compat({ targets: { chrome: '26', firefox: 4 } });
compat({ targets: { cloudflare: 'latest' } });
compat({ targets: { gas: 'latest' } });
compat({ targets: { ladybird: '2026.47.7' } });
compat({ targets: { browsers: { chrome: '26', firefox: 4 } } });
compat({ targets: { and_chr: 80, and_ff: 68, ie_mob: 11, ios_saf: '12.2', op_mob: 40 } });
compat({ targets: { browsers: { and_chr: 80, and_ff: 68, ie_mob: 11, ios_saf: '12.2', op_mob: 40 } } });
compat({ targets: { chromeandroid: 80, explorer: 11, fx: 68, oculus: '5.0', opera_mobile: 40, reactnative: '0.70', ya_android: '26.8' } });
compat({ targets: { chrome: '26', firefox: 4, esmodules: true, node: 'current', browsers: ['> 1%'] } });
compat({ version: '3.0' });
compat({ inverse: true });

// @ts-expect-error
compat({ modules: 123 });
// @ts-expect-error
compat({ inverse: 'incorrect' });
// @ts-expect-error
compat({ exclude: 123 });
// @ts-expect-error
compat({ targets: 123 });

compat.compat();
compat.compat({});
compat.compat({ modules: 'core-js/actual' });
compat.compat({ modules: 'es.array.push' });
compat.compat({ modules: /^es\.array\./ });
compat.compat({ modules: ['core-js/actual', /^es\.array\./] });
compat.compat({ exclude: 'core-js/actual' });
compat.compat({ exclude: 'es.array.push' });
compat.compat({ exclude: /^es\.array\./ });
compat.compat({ exclude: ['core-js/actual', /^es\.array\./] });
compat.compat({ modules: null });
compat.compat({ exclude: null });
compat.compat({ modules: 'core-js/actual', exclude: /^es\.array\./ });
compat.compat({ targets: '> 1%' });
compat.compat({ targets: ['defaults', 'last 5 versions'] });
compat.compat({ targets: { esmodules: true, node: 'current', browsers: ['> 1%'] } });
compat.compat({ targets: { chrome: '26', firefox: 4 } });
compat.compat({ targets: { cloudflare: 'latest' } });
compat.compat({ targets: { gas: 'latest' } });
compat.compat({ targets: { ladybird: '2026.47.7' } });
compat.compat({ targets: { browsers: { chrome: '26', firefox: 4 } } });
compat.compat({ targets: { and_chr: 80, and_ff: 68, ie_mob: 11, ios_saf: '12.2', op_mob: 40 } });
compat.compat({ targets: { browsers: { and_chr: 80, and_ff: 68, ie_mob: 11, ios_saf: '12.2', op_mob: 40 } } });
compat.compat({ targets: { chrome: '26', firefox: 4, esmodules: true, node: 'current', browsers: ['> 1%'] } });
compat.compat({ version: '3.0' });
compat.compat({ inverse: true });

// @ts-expect-error
compat.compat({ modules: 123 });
// @ts-expect-error
compat.compat({ inverse: 'incorrect' });
// @ts-expect-error
compat.compat({ exclude: 123 });
// @ts-expect-error
compat.compat({ targets: 123 });

compat2();
compat2({});
compat2({ modules: 'core-js/actual' });
compat2({ modules: 'es.array.push' });
compat2({ modules: /^es\.array\./ });
compat2({ modules: ['core-js/actual', /^es\.array\./] });
compat2({ exclude: 'core-js/actual' });
compat2({ exclude: 'es.array.push' });
compat2({ exclude: /^es\.array\./ });
compat2({ exclude: ['core-js/actual', /^es\.array\./] });
compat2({ exclude: null });
compat2({ modules: 'core-js/actual', exclude: /^es\.array\./ });
compat2({ targets: '> 1%' });
compat2({ targets: ['defaults', 'last 5 versions'] });
compat2({ targets: { esmodules: true, node: 'current', browsers: ['> 1%'] } });
compat2({ targets: { chrome: '26', firefox: 4 } });
compat2({ targets: { cloudflare: 'latest' } });
compat2({ targets: { gas: 'latest' } });
compat2({ targets: { ladybird: '2026.47.7' } });
compat2({ targets: { browsers: { chrome: '26', firefox: 4 } } });
compat2({ targets: { and_chr: 80, and_ff: 68, ie_mob: 11, ios_saf: '12.2', op_mob: 40 } });
compat2({ targets: { browsers: { and_chr: 80, and_ff: 68, ie_mob: 11, ios_saf: '12.2', op_mob: 40 } } });
compat2({ targets: { chrome: '26', firefox: 4, esmodules: true, node: 'current', browsers: ['> 1%'] } });
compat2({ version: '3.0' });
compat2({ inverse: true });

// @ts-expect-error
compat2({ modules: 123 });
// @ts-expect-error
compat2({ inverse: 'incorrect' });
// @ts-expect-error
compat2({ exclude: 123 });
// @ts-expect-error
compat2({ targets: 123 });
