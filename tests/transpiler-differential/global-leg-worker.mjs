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
// The host's own list of the internal modules it has loaded, in load order. With `lazyHost`, the
// modules behind the lazy host globals (`launch` in realm-runner.mjs), the strip leaves those
// globals unloaded, and a module that reaches one afterwards is reported instead of observed.
// The list is read by index and the names by key: no method of the stripped realm takes part
const loaded = process.moduleLoadList;
const lazyHost = workerData.strip !== false && workerData.lazyHost ? Object.create(null) : null;
let stripped = 0;
let key = null;
// `globalThis` is stripped WITH `Iterator`: usage-global must inject es.global-this for every
// bare read on old targets, and the injected module restores the binding before any body or
// rig-aliases read, since imports evaluate first. unlike the pure leg there is no rewrite to
// shield the reference: a missed injection must throw here, which is the leg's whole point
if (workerData.strip !== false) {
  const globals = [...workerData.stripGlobals ?? STRIP_GLOBALS];
  const statics = {};
  for (const feature of workerData.missing ?? []) {
    const [name, member] = feature.split('.', 2);
    if (member) (statics[name] ??= []).push(member);
    else globals.push(name);
  }
  if (lazyHost) {
    for (const name of workerData.lazyHost) lazyHost[name] = true;
    // core-js reads `navigator` while it loads, and this one is cheap
    Object.getOwnPropertyDescriptor(globalThis, 'navigator')?.get?.call(globalThis);
  }
  const before = loaded?.length;
  runInThisContext(buildStripScript(globals, [], statics, false, !lazyHost, workerData.keepStatics));
  stripped = loaded?.length;
  // no file: the caller asks what a full strip loads
  if (workerData.file === undefined) key = Array.isArray(loaded) ? loaded.slice(before).join('\n') : 'WORKER-CRASH|the host lists no modules';
}

if (workerData.file !== undefined) {
  key = await observeModule(() => workerData.sourceType === 'script'
    ? createRequire(workerData.file)(workerData.file)
    : import(pathToFileURL(workerData.file).href), workerData.observeExports);
  if (lazyHost) for (let index = stripped; index < loaded.length; index++) {
    if (lazyHost[loaded[index]] === true) key = 'WORKER-CRASH|a lazy host global was loaded after the strip';
  }
}
// eslint-disable-next-line unicorn/require-post-message-target-origin -- worker_threads postMessage's 2nd arg is a transferList, not a targetOrigin
parentPort.postMessage(key);
// close the port so the event loop drains and the thread ends NATURALLY: the main thread
// awaits this exit instead of calling `terminate()` - forcible isolate disposal at this
// spawn volume is the Windows ACCESS_VIOLATION class the leg kept dying of
parentPort.close();
