import { deepEqual, strictEqual, throws } from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { basename, join, parse } from 'node:path';
import definitions from '@core-js/compat/built-in-definitions' with { type: 'json' };
import { assertES5 } from '../../scripts/assert-es5.mjs';
import { unknownExpectedFailures } from '../karma/e2e-libs-diagnostics.mjs';
import { strictWarn } from '../transpiler-integration/warning-policy.mjs';
import { makeBabelPlugin } from './babel.mjs';
import { allCells } from './cells.mjs';
import { libraries } from './libraries.mjs';
import { reconcileRows, runtimeVerdict } from './manifest.mjs';
import { HERE, NODE_MODULES, ROOT, isCoreJsModule, isExerciseChecker } from './paths.mjs';
import { assertWorkspacePayload } from './payload.mjs';
import { createSandbox } from './stripped-realm.mjs';
import { tsSources } from './ts-sources.mjs';

throws(() => assertES5('() => 1', 'fixture'), /fixture: not ES5/u);
deepEqual(unknownExpectedFailures(allCells(libraries).map(entry => entry.label)), []);
strictEqual(libraries.filter(lib => lib.bothProvidersExpandEntry).length, 1);

const resolveSource = tsSources().resolveId;
strictEqual(resolveSource('css-what/package.json'), null);
strictEqual(resolveSource('entities/decode').endsWith(join('src', 'decode.ts')), true);
strictEqual(resolveSource('planck').endsWith(join('src', 'main.ts')), true);
strictEqual(resolveSource('./Parser.js', join(NODE_MODULES, 'htmlparser2', 'src', 'index.ts')).endsWith(join('src', 'Parser.ts')), true);
strictEqual(resolveSource('./serializer', join(NODE_MODULES, 'planck', 'src', 'main.ts')).endsWith(join('serializer', 'index.ts')), true);
strictEqual(resolveSource('./index.ts/child', join(NODE_MODULES, 'htmlparser2', 'src', 'index.ts')), null);
strictEqual(resolveSource('../src/Parser.js', join(NODE_MODULES, 'htmlparser2', 'src-extra', 'index.ts')), null);

const first = { label: 'first', runtime: 'passed', snapshotState: 'ok', checks: 3 };
const second = { label: 'second', runtime: 'failed', error: 'bundle failed' };
const cells = [{ label: first.label }, { label: second.label }];
deepEqual(reconcileRows(cells, [second, first]), [first, second]);
throws(() => reconcileRows(cells, [first]), /expected 2 cell results/u);
throws(() => reconcileRows(cells, [first, first]), /1 unique/u);
throws(() => reconcileRows(cells, [first, { label: 'unrequested' }]), /missing result for second/u);
deepEqual(runtimeVerdict('drift', false), { runtime: 'failed', snapshotState: 'drift' });
deepEqual(runtimeVerdict('updated', false), { runtime: 'failed', snapshotState: 'updated' });
deepEqual(runtimeVerdict('ok', true), { runtime: 'failed', snapshotState: 'ok' });
deepEqual(runtimeVerdict('providers agree', false), { runtime: 'passed', snapshotState: 'providers agree' });

const checkerPath = join(HERE, 'exercises', 'checks.mjs');
strictEqual(isExerciseChecker(checkerPath), true);
strictEqual(isExerciseChecker(`${ checkerPath }?commonjs-proxy`), false);
const legacy = join(HERE, 'node_modules', 'core-js-pure', 'modules', 'es.array.map.js');
const pure = join(ROOT, 'packages', 'core-js-pure', 'modules', 'es.array.map.js');
const global = join(ROOT, 'packages', 'core-js', 'modules', 'es.array.map.js');
const nestedInWorkspace = join(ROOT, 'packages', 'core-js', 'node_modules', 'three', 'index.js');
const otherCheckout = join(parse(ROOT).root, `${ basename(ROOT) }-sibling`);
strictEqual(isCoreJsModule(pure), true);
strictEqual(isCoreJsModule(legacy), true);
strictEqual(isCoreJsModule(join(otherCheckout, 'packages', 'core-js', 'index.js')), false);
strictEqual(isCoreJsModule(nestedInWorkspace), false);

const chunk = { modules: { [legacy]: { renderedLength: 199_000 }, [nestedInWorkspace]: { renderedLength: 50_000 }, [pure]: { renderedLength: 2_000 } } };
throws(() => assertWorkspacePayload({ chunk }, 'XRegExp'), /only 2000b of workspace core-js/u);
chunk.modules[global] = { renderedLength: 8_000 };
assertWorkspacePayload({ chunk }, 'XRegExp');

const sibling = { code: 'PLUGIN_WARNING', plugin: 'core-js-unplugin-helper', message: 'sibling warning' };
let forwarded;
strictWarn(sibling, warning => { forwarded = warning; });
strictEqual(forwarded, sibling);
throws(() => strictWarn({ code: 'IMPORT_IS_UNDEFINED', message: 'absent export' }), /IMPORT_IS_UNDEFINED: absent export/u);
throws(() => strictWarn({ ...sibling, plugin: 'core-js-unplugin:post' }), /sibling warning/u);

// the stripped sandbox must not copy ponyfilled host globals (e.g. queueMicrotask)
deepEqual(Object.getOwnPropertyNames(createSandbox()).filter(key => Object.hasOwn(definitions.globals, key)), []);
strictEqual(Object.hasOwn(definitions.globals, 'queueMicrotask'), true);

// Plain Babel down-compilation cache: rejected for provider builds, keeps extension filter,
// isolates returned objects, separates distinct inputs per id, skips core-js, keeps ESM + inline helpers.
throws(() => makeBabelPlugin({ method: 'usage-global' }, new Map()), TypeError);
const babelCache = new Map();
const plainBabel = makeBabelPlugin(null, babelCache);
strictEqual(plainBabel.transform.filter.id instanceof RegExp, true);
const sampleId = join(HERE, 'exercises', '__sample__.mjs');
const sampleCode = 'class A {} export class B extends A {}';
const babelContext = { error(message) { throw new Error(message); } };
const firstTransformed = await plainBabel.transform.handler.call(babelContext, sampleCode, sampleId);
strictEqual(firstTransformed.code.includes('rollupPluginBabelHelpers'), false);
strictEqual(babelCache.get(sampleId).size, 1);
babelCache.get(sampleId).get(sampleCode).code = '/* cached */';
strictEqual(firstTransformed.code.includes('export var B'), true);
const nextPlainBabel = makeBabelPlugin(null, babelCache);
const secondTransformed = await nextPlainBabel.transform.handler.call(babelContext, sampleCode, sampleId);
strictEqual(secondTransformed.code, '/* cached */');
secondTransformed.code = 'mutated';
const thirdTransformed = await nextPlainBabel.transform.handler.call(babelContext, sampleCode, sampleId);
strictEqual(thirdTransformed.code, '/* cached */');
await plainBabel.transform.handler.call(babelContext, 'export const f = x => x;', sampleId);
strictEqual(babelCache.get(sampleId).size, 2);
strictEqual(await plainBabel.transform.handler.call(babelContext, 'var x = 1;', global), null);
strictEqual(babelCache.has(global), false);

// `deadline-exercise.mjs` exits cleanly with code 1 instead of looping if IPC closes before reporting.
const disconnectSignal = AbortSignal.timeout(60_000);
const disconnectedChild = fork(new URL('./deadline-exercise.mjs', import.meta.url), {
  signal: disconnectSignal,
  execArgv: [],
  stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
});
const childReady = once(disconnectedChild, 'message', { signal: disconnectSignal });
try {
  // With `disconnect` removed, `send()`'s callback exits on `ERR_IPC_CHANNEL_CLOSED`; baseline loops.
  disconnectedChild.send({
    module: 'data:text/javascript,export async function run() {'
      + ' await new Promise(resolve => process.once("message", resolve));'
      + ' process.removeAllListeners("disconnect"); process.disconnect(); throw new Error("late"); }',
    method: 'run',
    args: [],
  });
  const [readyMessage] = await childReady;
  deepEqual(readyMessage, { type: 'e2e-libs:ready' });
  const childExited = once(disconnectedChild, 'exit', { signal: disconnectSignal });
  disconnectedChild.send('disconnect');
  deepEqual(await childExited, [1, null]);
} finally {
  if (disconnectedChild.exitCode === null && disconnectedChild.signalCode === null) disconnectedChild.kill('SIGKILL');
}
