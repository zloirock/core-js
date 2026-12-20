// A declined literal wrapper retains its written iteration, independently of other claims.
// A fully consumed object capture retains coercion, but no private binding without readers.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { createContext, runInContext, runInNewContext } from 'node:vm';
import babelPlugin from '../../packages/core-js-babel-plugin/index.js';
import createUnplugin from '../../packages/core-js-unplugin/internals/plugin.js';
import { walkAstNodes } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { createChecker, repeatsDefaultPass } from '../polyfill-provider/harness.mjs';

const { BABEL_REQUIRE_FROM } = process.env;
const requireBabel = BABEL_REQUIRE_FROM
  ? createRequire(pathToFileURL(`${ path.resolve(BABEL_REQUIRE_FROM) }/`).href)
  : createRequire(import.meta.url);
const { transformAsync, parseSync } = requireBabel('@babel/core');
const traverse = requireBabel('@babel/traverse').default;
const { check, checkTruthy, finish } = createChecker('native-wrapper-preparation');
const options = { configFile: false, babelrc: false, filename: 'input.mjs' };

function inspect(code) {
  let spreads = 0;
  let emptyPatterns = 0;
  let liveRefs = 0;
  let deadRefs = 0;
  const seenBindings = new Set();
  // eslint-disable-next-line node/no-sync -- structural assertions inspect one completed output synchronously
  const ast = parseSync(code, options);
  walkAstNodes({
    root: ast,
    visit(node) {
      if (node.type === 'SpreadElement') spreads++;
      if (node.type === 'ObjectPattern' && !node.properties.length) emptyPatterns++;
    },
  });
  traverse(ast, {
    ObjectProperty(path) {
      if (path.parent.type !== 'ObjectPattern' || path.node.computed || path.node.shorthand) return;
      if (path.node.key.type !== 'Identifier' || (path.node.key.name !== 'x' && path.node.key.name !== 'y')) return;
      if (path.node.value.type !== 'Identifier') return;
      const binding = path.scope.getBinding(path.node.value.name);
      if (!binding || seenBindings.has(binding)) return;
      seenBindings.add(binding);
      if (binding.referenced) liveRefs++;
      else deadRefs++;
    },
  });
  return { spreads, emptyPatterns, liveRefs, deadRefs };
}

// Controls make structural observations non-vacuous before inspecting transformed code.
check('spread detector control', inspect('const a = [...[Array]];').spreads, 1);
check('dead capture detector control/live', inspect('const { x: _ref } = source;').liveRefs, 0);
check('dead capture detector control/dead', inspect('const { x: _ref } = source;').deadRefs, 1);
check('dead renamed capture detector control/live', inspect('const { x: _capture } = source;').liveRefs, 0);
check('dead renamed capture detector control/dead', inspect('const { x: _capture } = source;').deadRefs, 1);
check('live capture detector control/live', inspect('const { x: _ref } = source; use(_ref);').liveRefs, 1);
check('live capture detector control/dead', inspect('const { x: _ref } = source; use(_ref);').deadRefs, 0);
check('live renamed capture detector control/live', inspect('const { x: _capture } = source; use(_capture);').liveRefs, 1);
check('live renamed capture detector control/dead', inspect('const { x: _capture } = source; use(_capture);').deadRefs, 0);
check('coercion detector control', inspect('const { x: {} } = source;').emptyPatterns, 1);

const cases = [
  ['native', 'const [{ from }] = [...[Array]]; use(from);', 1],
  ['neighbour', 'const [{ from }] = [...[Array]]; use(from); [1].at(0);', 1],
  ['constructor', 'const [head, { groupBy }] = [...[0], Map]; use(head, groupBy);', 1],
  ['nested spread', 'const [{ from }] = [...[...[Array]]]; use(from); [1].includes(1);', 2],
  ['assignment', 'let from; ([{ from }] = [...[Array]]); use(from); [1].at(0);', 1],
  ['loop', 'for (const [{ from }] = [...[Array]]; cond;) use(from); [1].at(0);', 1],
  ['keyed capture', 'const { x: { [(effect(), "from")]: from } } = { x: Array }; use(from);', 0, false],
  ['deep capture', 'const { x: { y: { [(effect(), "of")]: of } } } = { x: { y: Array } }; use(of);', 0, false],
  ['exported function', 'export function read() { const { x: { [(effect(), "from")]: from } } = { x: Array }; return from; }', 0, false],
  ['live capture', 'const { x: { [(effect(), "from")]: from, length } } = { x: Array }; use(from, length);', 0, true],
  ['opaque capture', 'const { x: { [(effect(), "at")]: at } } = source; use(at);', 0, true],
];

for (const method of ['usage-pure', 'usage-global']) for (const [name, source, spreads, live] of cases) {
  const pluginOptions = { method, version: '4.0', targets: { ie: 11 } };
  for (const leg of ['babel', 'unplugin', 'pre+post']) {
    if (repeatsDefaultPass(leg)) continue;
    let code;
    if (leg === 'babel') code = (await transformAsync(source, { ...options, plugins: [[babelPlugin, pluginOptions]] })).code;
    else {
      const plugin = createUnplugin(pluginOptions);
      code = plugin.transform(source, '/input.mjs', leg === 'pre+post' ? 'pre' : 'single')?.code ?? source;
      if (leg === 'pre+post') code = plugin.transform(code, '/input.mjs', 'post')?.code ?? code;
    }
    const label = `${ name }/${ method }/${ leg }`;
    const facts = inspect(code);
    check(`${ label }/written spread survives`, facts.spreads, spreads);
    if (live !== undefined && method === 'usage-pure') {
      check(`${ label }/capture has a reader`, facts.liveRefs > 0, live);
      check(`${ label }/no dead capture binding`, facts.deadRefs, 0);
      if (!live) check(`${ label }/coercion survives`, facts.emptyPatterns, 1);
    }
    if (name === 'neighbour' || name === 'constructor') {
      checkTruthy(`${ label }/other claim really injects`, code.includes(method === 'usage-pure' ? '@core-js/pure/' : 'core-js/modules/'));
    }
  }
}

// The native pattern can be lowered before Program.exit. Its former capture must not
// turn into a new destructuring declaration after the sibling's lowering has finished.
for (const [name, source, expected] of [
  ['keyed', 'const { x: { [(effect(), "from")]: from } } = { x: Array }; publish(from([3]));', '[[3]]'],
  ['array', `
    function read(unknown) {
      for (const e of [Array]) {
        const [{ [(effect(), "of")]: of }, { length }] = [e, unknown];
        publish(of(3), length);
      }
    }
    read({ length: 7 });
  `, '[[3],7]'],
]) {
  const { code, ast } = await transformAsync(source, {
    ...options,
    ast: true,
    plugins: [
      [babelPlugin, { method: 'usage-pure', version: '4.0', targets: { ie: 11 } }],
      ...['destructuring', 'block-scoping', 'for-of', 'computed-properties', 'modules-commonjs']
        .map(transform => requireBabel(`@babel/plugin-transform-${ transform }`)),
    ],
  });
  let patterns = 0;
  walkAstNodes({ root: ast, visit(node) {
    if (node.type === 'ObjectPattern' || node.type === 'ArrayPattern') patterns++;
  } });
  check(`${ name }/shared lowering leaves no patterns`, patterns, 0);
  let result;
  let effects = 0;
  runInNewContext(code, {
    require: requireBabel,
    effect() { effects++; },
    publish(...values) { result = JSON.stringify(values); },
  });
  check(`${ name }/shared lowering preserves the result`, result, expected);
  check(`${ name }/shared lowering preserves the key effect`, effects, 1);
}

// Reparse the printed result before lowering: a binding-free pattern in a for-init
// can make downstream destructuring lowering hide adjacent bindings in an IIFE.
for (const [name, source, expected] of [
  ['for-init', 'for (const { x: { [(effect(), "from")]: from } } = { x: Array }; step();) publish(from([3]));', [[3]]],
  ['for-init sibling', `
    for (let before = effect(), { x: { [(effect(), "from")]: from }, other } = { x: Array, other: 7 }, after = effect(); step();)
      publish(from([3]), other, before, after);
  `, [[3], 7, 11, 11]],
  ['for-init array', `
    for (const Ctor of [Array]) {
      for (const [{ [(effect(), "of")]: of }, { length }] = [Ctor, { length: 7 }]; step();) publish(of(3), length);
    }
  `, [[3], 7]],
]) for (const leg of ['babel', 'unplugin', 'pre+post']) {
  const pluginOptions = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
  const plugin = createUnplugin(pluginOptions);
  const printed = leg === 'babel'
    ? (await transformAsync(source, { ...options, plugins: [[babelPlugin, pluginOptions]] })).code
    : plugin.transform(source, '/input.mjs', leg === 'pre+post' ? 'pre' : 'single')?.code ?? source;
  const lowered = (await transformAsync(printed, {
    ...options,
    plugins: ['destructuring', 'for-of', 'block-scoping', 'computed-properties']
      .map(transform => requireBabel(`@babel/plugin-transform-${ transform }`)),
  })).code;
  const output = leg === 'pre+post' ? plugin.transform(lowered, '/input.mjs', 'post')?.code ?? lowered : lowered;
  const { code } = await transformAsync(output, {
    ...options,
    plugins: [requireBabel('@babel/plugin-transform-modules-commonjs')],
  });
  for (const stripped of [false, true]) {
    const events = [];
    let turns = 0;
    const context = createContext({
      require: requireBabel,
      effect() { events.push('key'); return 11; },
      step() { events.push('test'); return turns++ === 0; },
      publish(...values) { events.push(JSON.stringify(values)); },
    });
    if (stripped) runInContext('delete Array.from; delete Array.of;', context);
    let error = null;
    try {
      runInContext(code, context);
    } catch (error_) { error = error_.name; }
    const label = `${ name }/${ leg }/${ stripped ? 'stripped' : 'full' }`;
    check(`${ label }/lowered bindings remain visible`, error, null);
    check(`${ label }/lowered effects and result`, JSON.stringify(events), JSON.stringify([
      ...name === 'for-init sibling' ? ['key', 'key', 'key'] : ['key'],
      'test',
      JSON.stringify(expected),
      'test',
    ]));
  }
}
// Nullish binding coercion precedes computed keys. ES5 destructuring lowering itself
// violates this order, so compare the source with our printed, unlowered programs here.
for (const [name, source, expected] of [
  ['partial default', `
    function read({ [(effect(), 'of')]: of, length } = globalThis.window?.self.Array) { return [of, length]; }
    try { read(); } catch (error) { publish(error.name); }
  `, ['TypeError']],
  ['selected argument', `
    function read(flag, value) {
      return (([{ [(effect(), 'from')]: from, missing = (effect('default'), 7) }], extra) => {
        effect('body'); return [from, missing, extra];
      })([(effect('source'), flag ? Array : value)], (effect('argument'), 11));
    }
    try { read(false, null); } catch (error) { publish(error.name); }
  `, ['source', 'argument', 'TypeError']],
]) for (const leg of ['native', 'babel', 'unplugin', 'pre+post']) {
  const pluginOptions = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
  const plugin = createUnplugin(pluginOptions);
  let code = leg === 'native' ? source : leg === 'babel'
    ? (await transformAsync(source, { ...options, plugins: [[babelPlugin, pluginOptions]] })).code
    : plugin.transform(source, '/input.mjs', leg === 'pre+post' ? 'pre' : 'single')?.code ?? source;
  if (leg === 'pre+post') code = plugin.transform(code, '/input.mjs', 'post')?.code ?? code;
  code = (await transformAsync(code, {
    ...options,
    plugins: [requireBabel('@babel/plugin-transform-modules-commonjs')],
  })).code;
  const events = [];
  runInNewContext(code, {
    require: requireBabel,
    window: null,
    effect(kind = 'key') { events.push(kind); },
    publish(value) { events.push(value); },
  });
  check(`${ name }/${ leg }/coercion precedes the key`, JSON.stringify(events), JSON.stringify(expected));
}

// Sibling transforms clone the getter inserted for an opted-out native slot. Its
// source opt-out must survive those clones, not only a later print/parse boundary.
const optedOutSource = `
  function read({ from,
    // core-js-disable-next-line
    of,
  } = Array) { publish(from([3]), of()); }
  read();
`;
for (const leg of ['babel', 'babel/reparsed', 'unplugin', 'pre+post']) {
  const pluginOptions = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
  const plugins = ['parameters', 'destructuring', 'block-scoping', 'computed-properties', 'modules-commonjs']
    .map(transform => requireBabel(`@babel/plugin-transform-${ transform }`));
  let code;
  if (leg.startsWith('babel')) {
    code = (await transformAsync(optedOutSource, {
      ...options,
      plugins: [[babelPlugin, pluginOptions], ...plugins],
    })).code;
    if (leg === 'babel/reparsed') code = (await transformAsync(code, {
      ...options,
      plugins: [[babelPlugin, pluginOptions]],
    })).code;
  } else {
    const plugin = createUnplugin(pluginOptions);
    const printed = plugin.transform(optedOutSource, '/input.mjs', leg === 'pre+post' ? 'pre' : 'single')?.code ?? optedOutSource;
    code = (await transformAsync(printed, { ...options, plugins })).code;
    if (leg === 'pre+post') code = plugin.transform(code, '/input.mjs', 'post')?.code ?? code;
  }
  let result;
  const context = createContext({ require: requireBabel, publish(...values) { result = JSON.stringify(values); } });
  runInContext('delete Array.from; Array.of = function () { return 41; };', context);
  runInContext(code, context);
  check(`${ leg }/co-transform preserves the opted-out slot`, result, '[[3],41]');
}

// Array iterator closing is observable before lowering. Babel's standalone array
// destructuring lowering bypasses the iterator even without our plugin; keep this
// oracle on the printed JS so it tests the capture decision rather than that lowering.
const iteratorClose = `
  const events = [];
  const prototype = Object.getPrototypeOf([][Symbol.iterator]());
  const previous = Object.getOwnPropertyDescriptor(prototype, 'return');
  function read([{ at: first, [(Object.defineProperty(prototype, 'return', {
    configurable: true,
    get() {
      events.push('return');
      return function () { events.push('close'); return {}; };
    },
  }), 'flat')]: second }] = [[1, 2], 3]) {
    return [typeof first, typeof second];
  }
  try { publish(read(), events); }
  finally {
    if (previous) Object.defineProperty(prototype, 'return', previous);
    else delete prototype.return;
  }
`;
for (const leg of ['native', 'babel', 'unplugin', 'pre+post']) {
  const pluginOptions = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
  const plugin = createUnplugin(pluginOptions);
  let printed = leg === 'native' ? iteratorClose : leg === 'babel'
    ? (await transformAsync(iteratorClose, { ...options, plugins: [[babelPlugin, pluginOptions]] })).code
    : plugin.transform(iteratorClose, '/input.mjs', leg === 'pre+post' ? 'pre' : 'single')?.code ?? iteratorClose;
  if (leg === 'pre+post') printed = plugin.transform(printed, '/input.mjs', 'post')?.code ?? printed;
  const { code } = await transformAsync(printed, {
    ...options,
    plugins: [requireBabel('@babel/plugin-transform-modules-commonjs')],
  });
  let result;
  runInNewContext(code, { require: requireBabel, publish(...values) { result = JSON.stringify(values); } });
  check(`iterator close/${ leg }`, result, '[["function","function"],["return","close"]]');
}

finish();
