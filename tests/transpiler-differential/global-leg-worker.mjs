// One stripped-realm evaluation for the usage-global leg: a worker thread IS the realm (own
// isolate, own globals, own module caches - and, unlike ShadowRealm, it dies with its memory:
// realms are never reclaimed, so a full-corpus shard OOMs on them). Strips the
// manifest builtins FIRST, then imports the target module, computes its runtimeKey inside and
// posts the key string back.
import { createRequire } from 'node:module';
import { runInThisContext } from 'node:vm';
import { parentPort, workerData } from 'node:worker_threads';
import { pathToFileURL } from 'node:url';
import { buildStripScript, STRIP_GLOBALS } from './strip-manifest.mjs';
import { observeModule } from './serialize.mjs';
// Node's lazy CJS lexer can need the native Promise. Initialize it with a foreign,
// side-effect-free helper before stripping; core-js must still load only afterwards.
import '../helpers/restore-property.cjs';

// old browsers ship `self` natively; Node does not. predefine the realm-global alias the
// full-env native leg uses (non-enumerable, so rest/spread global probes count the same)
if (workerData.nativeAlias !== false) Object.defineProperty(globalThis, 'self', { value: globalThis, configurable: true, enumerable: false, writable: true });
// `globalThis` is stripped WITH `Iterator`: usage-global must inject es.global-this for every
// bare read on old targets, and the injected module restores the binding before any body or
// rig-aliases read, since imports evaluate first. unlike the pure leg there is no rewrite to
// shield the reference: a missed injection must throw here, which is the leg's whole point
if (workerData.strip !== false) {
  const globals = [...workerData.stripGlobals ?? STRIP_GLOBALS];
  const statics = {};
  for (const feature of workerData.missing ?? []) {
    const [name, key] = feature.split('.', 2);
    if (key) (statics[name] ??= []).push(key);
    else globals.push(name);
  }
  runInThisContext(buildStripScript(globals, [], statics));
}

const key = await observeModule(() => workerData.sourceType === 'script'
  ? createRequire(workerData.file)(workerData.file)
  : import(pathToFileURL(workerData.file).href), workerData.observeExports);
// eslint-disable-next-line unicorn/require-post-message-target-origin -- worker_threads postMessage's 2nd arg is a transferList, not a targetOrigin
parentPort.postMessage(key);
// close the port so the event loop drains and the thread ends NATURALLY: the main thread
// awaits this exit instead of calling `terminate()` - forcible isolate disposal at this
// spawn volume is the Windows ACCESS_VIOLATION class the leg kept dying of
parentPort.close();
