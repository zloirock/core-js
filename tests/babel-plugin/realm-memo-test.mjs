// The realm memo may merge only evaluations nothing can tell apart, and must keep the rest live.
import { pathToFileURL } from 'node:url';
import { admitRealmRun, createRealmMemo, enableRealmMemo } from '../transpiler-differential/realm-memo.mjs';
import { createTestDirectory } from '../transpiler-differential/temporary-directory.mjs';
import { createChecker } from '../polyfill-provider/harness.mjs';

const { check, checkTruthy, finish } = createChecker('realm-memo');
const HOST = new Set(['Date', 'Function', 'Math', 'Promise', 'eval', 'globalThis', 'performance', 'process', 'setTimeout']);
const directory = await createTestDirectory('realm-memo-');
let serial = 0;

async function write(text, name = `module-${ serial++ }.mjs`) {
  const file = path.join(directory, name);
  await fs.outputFile(file, text);
  return file;
}

async function key(file, options = {}) {
  return (await admitRealmRun(file, options, HOST)).key ?? null;
}

async function refused(file, options = {}) {
  return (await admitRealmRun(file, options, HOST)).reason !== undefined;
}

// two admitted evaluations: a refused one must not pass for a different one
async function differ(left, right) {
  const keys = [await key(...left), await key(...right)];
  return keys.every(value => typeof value === 'string') && keys[0] !== keys[1];
}

function importing(file) {
  return `export { r } from ${ JSON.stringify(pathToFileURL(file).href) }; export const effects = [];`;
}

try {
  const body = 'export const r = [1].at(0); export const effects = [];';
  const first = await write(body);
  check('one module', typeof await key(first), 'string');
  check('the same bytes under another name', await key(await write(body)), await key(first));
  check('other bytes', await differ([await write(body.replace('1', '2'))], [first]), true);

  const wrapped = await key(await write(importing(first)));
  check('wrappers of equal modules', await key(await write(importing(await write(body)))), wrapped);
  const other = await write(body.replace('1', '2'));
  check('wrappers of different modules', await differ([await write(importing(other))], [await write(importing(first))]), true);

  const launcher = await write("import './flag.mjs'; export const r = globalThis.flag; export const effects = [];", 'launcher.mjs');
  await write('globalThis.flag = 1;', 'flag.mjs');
  const flagged = await key(launcher);
  await write('globalThis.flag = 2;', 'flag.mjs');
  const rewritten = await key(launcher);
  check('a rewritten file of the same name', typeof rewritten === 'string' && rewritten !== flagged, true);
  await write('globalThis.flag = 1;', 'flag.mjs');
  check('the same file restored', await key(launcher), flagged);

  async function cycle(tag, value) {
    await write(`import { other } from './left-${ tag }.mjs'; export const own = ${ value }; export { other };`, `right-${ tag }.mjs`);
    return write(`import { own } from './right-${ tag }.mjs'; export const other = 3; export const r = own; export const effects = [];`, `left-${ tag }.mjs`);
  }
  const cyclic = await key(await cycle('a', 5));
  check('a cycle is admitted', typeof cyclic, 'string');
  check('an equal cycle under other names', await key(await cycle('b', 5)), cyclic);
  check('a cycle with another member', await differ([await cycle('c', 7)], [await cycle('d', 5)]), true);

  const shared = await write('export const box = {};');
  const twin = await write('export const box = {};');
  function pair(left, right) {
    return `import { box as a } from ${ JSON.stringify(pathToFileURL(left).href) }; import { box as b } from ${ JSON.stringify(pathToFileURL(right).href) };
      export const r = a === b; export const effects = [];`;
  }
  check('one module twice against two equal modules', await differ([await write(pair(shared, shared))], [await write(pair(shared, twin))]), true);

  check('strip: true is the default', await key(first, { strip: true }), await key(first));
  check('strip: false', await differ([first, { strip: false }], [first]), true);
  check('an explicit strip list', await differ([first, { stripGlobals: [] }], [first]), true);
  check('a strip list without a strip', await key(first, { strip: false, stripGlobals: ['Promise'] }), await key(first, { strip: false }));
  check('nativeAlias: true', await differ([first, { nativeAlias: true }], [first]), true);
  check('nativeAlias: false', await differ([first, { nativeAlias: false }], [first]), true);
  check('nativeAlias: false against true', await differ([first, { nativeAlias: false }], [first, { nativeAlias: true }]), true);
  check('sourceType: module is the default', await key(first, { sourceType: 'module' }), await key(first));
  check('an unknown option stays live', await refused(first, { timeout: 1 }), true);

  const relative = await write("import './child.mjs'; export const r = 1;");
  await fs.ensureDir(path.join(directory, 'folder.mjs'));
  await write('globalThis.loaded = 1;', 'child.mjs');
  await write('globalThis.loaded = 1;', 'child.cjs');
  await write('globalThis.loaded = 1;', 'child.js');
  const child = pathToFileURL(path.join(directory, 'child.mjs')).href;
  check('a path and the URL of one file', await key(await write(`import ${ JSON.stringify(child) }; export const r = 1;`)), await key(relative));

  for (const [name, source, options, file] of [
    ['process', 'export const r = process.pid;'],
    ['the clock', 'export const r = Date.now();'],
    ['chance', 'export const r = Math.random();'],
    ['chance taken out of Math', 'const { random } = Math; export const r = random();'],
    ['a computed Math member', 'const k = "random"; export const r = Math[k]();'],
    ['import.meta', 'export const r = import.meta.url;'],
    ['a computed import', 'const name = "./child.mjs"; export const r = await import(name);'],
    ['a Node module', "import fs from 'node:fs'; export const r = fs;"],
    ['a host slot of the realm object', 'export const r = typeof globalThis.process;'],
    ['a host slot of an aliased realm object', 'const root = Function("return this")(); export const r = typeof root.performance;'],
    ['a destructured host slot', 'const { process: p } = globalThis; export const r = typeof p;'],
    ['a host name read by a parameter the body shadows', 'function read(x = Date.now()) { const Date = 1; return x; } export const r = read();'],
    ['a Function body', 'export const r = Function("return process")();'],
    ['Function through the realm object', 'export const r = globalThis.Function("return process")();'],
    ['Function through its own method', 'export const r = Function.call(null, "return process")();'],
    ['eval', 'export const r = eval("1");'],
    ['a timer', 'setTimeout(() => {}); export const r = 1;'],
    ['a loader a fixture installs', "globalThis.require = id => id; export const r = require('./child.mjs');"],
    ['a foreign package', "import pad from 'left-pad'; export const r = pad;"],
    ['a missing file', "import './absent.mjs'; export const r = 1;"],
    ['a specifier with a query', "import './child.mjs?again'; export const r = 1;"],
    ['a specifier with a doubled slash', "import './/child.mjs'; export const r = 1;"],
    ['a specifier with a host', `import ${ JSON.stringify(child.replace('file:///', 'file://host/')) }; export const r = 1;`],
    ['a file: specifier without its path', "import 'file:./child.mjs'; export const r = 1;"],
    ['a directory named as a module', "import './folder.mjs'; export const r = 1;"],
    ['a data module with a fragment', 'import "data:text/javascript,globalThis.seen = 1;//#x"; export const r = 1;'],
    ['a specifier with an escape', "import './chil%64.mjs'; export const r = 1;"],
    ['a CommonJS module', "import './child.cjs'; export const r = 1;"],
    ['a module of an implicit format', "import './child.js'; export const r = 1;"],
    ['a file of the harness', `import ${ JSON.stringify(pathToFileURL(path.join(import.meta.dirname, '../transpiler-differential/serialize.mjs')).href) }; export const r = 1;`],
    ['broken syntax', 'export const r = ;'],
    ['a script entry', 'exports.r = 1; exports.effects = [];', { sourceType: 'script' }, 'script.cjs'],
    ['a script run as a module', 'exports.r = 1; exports.effects = [];', {}, 'module.cjs'],
    ['a module run as a script', body, { sourceType: 'script' }],
  ]) check(`live: ${ name }`, await refused(await write(source, file), options), true);

  for (const [name, source] of [
    ['the realm object', 'const root = Function("return this")(); root.self = root; export const r = typeof root.Promise;'],
    ['a local binding named as a host slot', 'const process = 1; export const r = process;'],
    ['a name the realm does not have', 'export const r = typeof installedByTheFixture;'],
    ['the polyfill package', "import from from '@core-js/pure/actual/array/from'; export const r = from([1]);"],
    ['a data module', 'import "data:text/javascript,delete WeakMap.prototype.getOrInsert"; export const r = 1;'],
    ['a module of the harness meant for fixtures', `import ${ JSON.stringify(pathToFileURL(path.join(import.meta.dirname, '../transpiler-differential/rig-aliases.mjs')).href) }; export const r = 1;`],
    ['an inert use of Function', 'export const r = [Function.prototype.call, typeof Function, (() => {}) instanceof Function];'],
  ]) check(`admitted: ${ name }`, typeof await key(await write(source)), 'string');
  const probe = await write('export const r = typeof fetch;');
  check('a name is judged against the realm asked about', `${ await refused(probe) } ${ (await admitRealmRun(probe, {}, new Set(['fetch']))).reason }`, 'false fetch');
  check('live: a data module that imports', await refused(await write('import "data:text/javascript,import \'node:fs\'"; export const r = 1;')), true);
  const packaged = "import from from '@core-js/pure/actual/array/from'; export const r = from([1]);";
  await fs.outputJson(path.join(directory, 'shadow/package.json'), {});
  check('live: the polyfill package under a temporary manifest', await refused(await write(packaged, 'shadow/entry.mjs')), true);

  function launcherOf(results) {
    const launched = [];
    async function launch(file) {
      launched.push(file);
      return results[Math.min(launched.length, results.length) - 1];
    }
    return { launch, launched };
  }
  async function memoized({ results, files, verify = false }) {
    const { run, stats } = createRealmMemo({ host: HOST, verify });
    const { launch, launched } = launcherOf(results);
    const seen = [];
    for (const file of files) seen.push((await run(file, {}, launch)).result);
    return { seen: seen.join(','), launches: launched.length, stats: Object.values(stats).join(',') };
  }
  const second = await write(body);
  const answer = { result: 'OK|1|[]', natural: true };
  const kept = await memoized({ results: [answer], files: [first, second, first] });
  check('an equal evaluation is reused', `${ kept.seen } ${ kept.launches } ${ kept.stats }`, 'OK|1|[],OK|1|[],OK|1|[] 1 2,1,0');
  const crashed = await memoized({ results: [{ result: 'WORKER-CRASH|x', natural: false }, answer], files: [first, second, first] });
  check('a crash is not remembered', `${ crashed.seen } ${ crashed.launches } ${ crashed.stats }`, 'WORKER-CRASH|x,OK|1|[],OK|1|[] 2 1,2,0');
  const live = await write('export const r = process.pid;');
  const always = await memoized({ results: [answer], files: [live, live] });
  check('a live module is evaluated every time', `${ always.launches } ${ always.stats }`, '2 0,0,2');
  const verified = await memoized({ results: [answer], files: [first, second], verify: true });
  check('verify evaluates a reused result again', `${ verified.launches } ${ verified.stats }`, '2 1,1,0');
  let caught = null;
  try {
    await memoized({ results: [answer, { result: 'OK|2|[]', natural: true }], files: [first, second], verify: true });
  } catch (error) {
    caught = error.message;
  }
  checkTruthy('verify fails on a different result', caught?.includes('OK|2|[]') && caught.includes('remembered as OK|1|[]'));

  const { run, stats } = createRealmMemo({ host: HOST });
  const joined = Promise.withResolvers();
  let launches = 0;
  let awaiting = 0;
  // settles once two runs await one evaluation; a run that launched its own would be a second launch
  function held() {
    launches++;
    return {
      // eslint-disable-next-line unicorn/no-thenable -- counts the runs awaiting this evaluation
      then(resolve) {
        if (++awaiting === 2) joined.resolve();
        // eslint-disable-next-line promise/prefer-await-to-then -- a thenable settles through its callback
        joined.promise.then(() => resolve(answer));
      },
    };
  }
  await Promise.all([run(first, {}, held), run(second, {}, held)]);
  check('evaluations in flight are shared', `${ launches } ${ Object.values(stats).join(',') }`, '1 1,1,0');

  const failing = createRealmMemo({ host: HOST });
  let attempts = 0;
  async function flaky() {
    if (!attempts++) throw new Error('spawn');
    return answer;
  }
  let thrown = null;
  try {
    await failing.run(first, {}, flaky);
  } catch (error) {
    thrown = error.message;
  }
  check('a failed launch is reported', thrown, 'spawn');
  check('a failed launch is not remembered', `${ (await failing.run(second, {}, flaky)).result } ${ attempts }`, 'OK|1|[] 2');

  const given = [];
  async function recording(file, options) {
    given.push(JSON.stringify(options));
    return answer;
  }
  const changing = { strip: false };
  const changed = createRealmMemo({ host: HOST }).run(first, changing, recording);
  changing.strip = true;
  await changed;
  check('the options are taken at the call', given.join(','), '{"strip":false}');

  const mode = process.env.REALM_MEMO;
  let refusal = null;
  process.env.REALM_MEMO = 'verfy';
  try {
    enableRealmMemo();
  } catch (error) {
    refusal = error.message;
  } finally {
    if (mode === undefined) delete process.env.REALM_MEMO;
    else process.env.REALM_MEMO = mode;
  }
  checkTruthy('an unknown mode is refused', refusal?.includes('verfy'));
} finally {
  await fs.remove(directory);
}
finish();
