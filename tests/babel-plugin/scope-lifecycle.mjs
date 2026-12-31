// Sibling lowerings consume the live tree and its scope in the same Babel pass.
// Printing and reparsing between plugins would conceal stale or missing bindings.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import plugin from '../../packages/core-js-babel-plugin/index.js';
import { createChecker, findNode } from '../polyfill-provider/harness.mjs';

const { BABEL_REQUIRE_FROM } = process.env;
const requireBabel = BABEL_REQUIRE_FROM
  ? createRequire(pathToFileURL(`${ path.resolve(BABEL_REQUIRE_FROM) }/`).href)
  : createRequire(import.meta.url);
const { transformAsync, parseAsync, transformFromAstAsync, types: t } = requireBabel('@babel/core');
const { check, checkDeep, checkTruthy, finish } = createChecker('scope-lifecycle');
const base = { filename: 'input.mjs', configFile: false, babelrc: false };
const options = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
function lowering(name) {
  return requireBabel.resolve(`@babel/plugin-transform-${ name }`);
}

function execute(code, values = {}) {
  const context = { exports: {}, result: null, ...values, require(source) {
    return source === './ref' ? { box: 'the-box' } : requireBabel(source);
  } };
  runInNewContext(code, context);
  return context;
}

for (const method of ['usage-global', 'usage-pure']) for (const [name, source, values, expected] of [
  ['nested-head', 'for (const [{ name, age }] of rows) { use(name.at(0), age.toFixed(2)); }', { rows: [[{ name: 'hi', age: 3 }]] }, [['h', '3.00']]],
  ['assignment-head', 'let x; for ({ at: x } of rows) { use(x.at(0)); }', { rows: [{ at: ['ok'] }] }, [['ok']]],
  ['shadowed-head', 'let target; for ({ entries: target } of list) { let target = 4; use(target); }', { list: [{ entries: 1 }] }, [[4]]],
]) {
  const { code } = await transformAsync(source, {
    ...base,
    plugins: [[plugin, { ...options, method }], lowering('destructuring'), lowering('for-of'), lowering('modules-commonjs')],
  });
  const seen = [];
  execute(code, { ...values, use(...args) { seen.push(args); } });
  checkDeep(`${ method }/${ name }`, seen, expected);
}

// Losing a moved declaration makes block-scoping rename the inner shadow onto it,
// or makes a loop's closures share the last iteration's assignment.
for (const reverse of [false, true]) for (const [name, source, expected] of [
  ['static-shadow', `const out = [];
function mkArray() { out.push('mk'); return Array; }
const { from, of } = mkArray();
{ let from = 1; out.push(from); }
out.push(typeof from, typeof of); result = out;`, ['mk', 1, 'function', 'function']],
  ['loop-capture', `const fns = []; function getArr() { return Array; }
for (let i = 0; i < 2; i++) { let { from: f, name } = getArr(); f = i; fns.push(() => [f, name]); }
result = fns.map(f => f());`, [[0, 'Array'], [1, 'Array']]],
  ['guard-capture', `const fns = []; let M = Map; if (flag) M = { groupBy() {} };
for (let i = 0; i < 2; i++) { let { groupBy: method, at, name } = M; method = i; fns.push(() => method); }
result = fns.map(f => f());`, [0, 1]],
]) {
  const plugins = [[plugin, options], lowering('block-scoping')];
  if (reverse) plugins.reverse();
  plugins.push(lowering('modules-commonjs'));
  const { code } = await transformAsync(source, { ...base, plugins });
  for (const flag of [false, true]) checkDeep(`${ name }/reverse=${ reverse }/flag=${ flag }`, execute(code, { flag }).result, expected);
}

const memoSource = `import { box } from './ref';
export function f(getArr) {
  const [{ at: first }] = [getArr().flat()];
  const [{ findLast: last = null }] = [getArr().flatMap(x => x)];
  return [first, last, box];
}`;
for (const passPerPreset of [false, true]) {
  const plugins = [lowering('modules-commonjs'), lowering('destructuring'), lowering('block-scoping')];
  const configuration = passPerPreset
    ? { passPerPreset, presets: [() => ({ plugins }), () => ({ plugins: [[plugin, options]] })] }
    : { plugins: [[plugin, options], ...plugins] };
  const { code } = await transformAsync(memoSource, { ...base, ...configuration });
  const context = execute(code);
  check(`memo namespace/passPerPreset=${ passPerPreset }`, context.exports.f(() => [[1]])[2], 'the-box');
}

// The canonical fast path may omit a full crawl, but it must publish every final
// declaration. The sibling also checks that UID allocation sees nested renamed refs.
for (const [name, source] of [
  ['guarded-split', 'let M = pickConstructor(); if (!M) M = Array; const { from: from3, of: of3, isArray } = M; export { from3, of3, isArray };'],
  ['canonical-ref', 'export function f(get) { return get().at(0) + get().at(1); }'],
  ['renamed-refs', memoSource],
]) {
  const missing = [];
  let collisions = 0;
  await transformAsync(source, { ...base, plugins: [[plugin, options], () => ({ post(file) {
    const names = new Set();
    file.path.traverse({ VariableDeclarator(p) {
      for (const [local, identifier] of Object.entries(p.get('id').getBindingIdentifiers())) {
        names.add(local);
        const binding = p.scope.getBinding(local);
        if (!binding || binding.identifier !== identifier) missing.push(local);
      }
    } });
    for (const prefix of ['ref', 'ref2', 'ref3', 'ref4']) if (names.has(file.scope.generateUid(prefix))) collisions++;
  } })] });
  checkDeep(`${ name }/registered declarations`, missing, []);
  check(`${ name }/UID collisions`, collisions, 0);
}

for (const name of [
  'array-wrap-inline-spread-hosts',
  'residual-excluded-receiver-claims',
  'audit-wrapper-element-memo',
  'effectful-iterator-key-past-a-realm-probe-runs-inside-the-guard',
]) {
  const source = await fs.readFile(new URL(`../transpiler-fixtures/usage-pure/${ name }/input.mjs`, import.meta.url), 'utf8');
  const { code: once } = await transformAsync(source, { ...base, plugins: [[plugin, options]] });
  let exits = 0;
  const { code: twice } = await transformAsync(source, { ...base, plugins: [[plugin, options], () => ({ visitor: { Program: { exit(p) {
    if (exits++ === 0) p.requeue();
  } } } })] });
  check(`${ name }/requeued exit`, twice, once);
  checkTruthy(`${ name }/exit control`, exits > 1);
  async function reuse(secondOptions) {
    const ast = await parseAsync(source, base);
    const first = await transformFromAstAsync(ast, source, { ...base, cloneInputAst: false, plugins: [[plugin, options]] });
    return (await transformFromAstAsync(ast, first.code, { ...base, cloneInputAst: false, plugins: [[plugin, secondOptions]] })).code;
  }
  check(`${ name }/reused AST`, await reuse(options), await reuse({ ...options }));
}

// A tree edited between two transforms is judged anew. The argument reads its own variable in the first one
// and another object in the second, and the static method behind it is served as in a fresh transform.
for (const method of ['usage-global', 'usage-pure']) {
  const config = { ...base, ast: true, cloneInputAst: false, plugins: [[plugin, { ...options, method }]] };
  const first = await transformAsync(`function read({ v }) { return v; }
const c = { v: { rows: ['abc'], v: { v: Math } } };
const x = read(x);
const { rows } = x;
use(rows.at(0));
const y = read(read(x));
use(y.fround(1.25));`, config);
  first.ast.program.body.find(node => node.declarations?.[0].id.name === 'x').declarations[0].init.arguments[0].name = 'c';
  const edited = first.code.replace('read(x)', 'read(c)');
  const again = await transformFromAstAsync(first.ast, edited, config);
  const fresh = await transformAsync(edited, config);
  checkTruthy(`${ method }/edited self-reading argument is served`, /math[./]fround/.test(fresh.code));
  check(`${ method }/edited self-reading argument`, again.code, fresh.code);
}

// One call another tool has made stands in two files transformed with the same options. Its argument reads its own
// variable in the first file and another object in the second, which is served as with a call made anew: the static
// method behind the call where its value is asked for, the array version where the type of a receiver is.
async function parseAround(source, call) {
  const ast = await parseAsync(source, base);
  findNode(ast.program.body, parent => {
    for (const [key, child] of Object.entries(parent)) {
      if (Array.isArray(child)) child.forEach((item, index) => {
        if (item?.name === 'hole') child[index] = call;
      });
      else if (child?.name === 'hole') parent[key] = call;
    }
    return false;
  });
  return ast;
}

function readCall(args) {
  return t.callExpression(t.identifier('read'), args.map(arg => t.identifier(arg)));
}

function sharedTreeConfig(method) {
  return { ...base, cloneInputAst: false, plugins: [[plugin, { ...options, method }]] };
}

for (const method of ['usage-global', 'usage-pure']) for (const { name, args, first, second, served } of [
  {
    name: 'value',
    args: ['x'],
    first: `function read({ v }) { return v; }
for (let i = 0; i < 2; i++) {
  var { val: x } = i ? hole : { val: { v: { val: ['ab'] } } };
}
use(x.at(0));`,
    second: `function read({ v }) { return v; }
const x = { v: { v: { v: Math } } };
const q = hole;
const y = read(read(q));
use(y.fround(1.25));`,
    served: /math[./]fround/,
  },
  {
    name: 'receiver type',
    args: ['x', 'x'],
    first: `function read({ v }) { return v; }
(function () {
  var { v: x } = (log(), hole);
  use(x.at(0));
})();`,
    second: `function read({ v }) { return v; }
const x = { v: { v: globalThis } };
const q = hole;
const g = read(q);
use(g.Array.from(1).at(0));`,
    served: /array[./](?:instance\/)?at/,
  },
]) {
  const config = sharedTreeConfig(method);
  const shared = readCall(args);
  await transformFromAstAsync(await parseAround(first, shared), first, config);
  const again = await transformFromAstAsync(await parseAround(second, shared), second, config);
  const fresh = await transformFromAstAsync(await parseAround(second, readCall(args)), second, sharedTreeConfig(method));
  checkTruthy(`${ method }/${ name } behind a call shared with another file is served`, served.test(fresh.code));
  check(`${ method }/${ name } behind a call shared with another file`, again.code, fresh.code);
}

// A tree another tool has built: the nodes below the program carry no positions.
async function parseWithoutPositions(code) {
  const ast = await parseAsync(code, base);
  findNode(ast.program.body, node => {
    for (const key of ['start', 'end', 'loc', 'range']) delete node[key];
    return false;
  });
  return ast;
}

// A member the source spells out is not told in such a tree from a read the plugin mints. Two loops read their own
// variables in the first transform. Then each initializer becomes the member its literal held, the same node moved,
// and the static method behind both is served as in a fresh transform.
for (const method of ['usage-global', 'usage-pure']) {
  const config = { ...base, ast: true, cloneInputAst: false, plugins: [[plugin, { ...options, method }]] };
  const source = `function read({ v }) { return v; }
const inner = { k: { val: { m: Math } } };
for (let i = 0; i < 2; i++) {
  var { val: first } = i ? read(first) : { val: { v: inner.k } };
}
const outer = { p: { val: first } };
for (let i = 0; i < 2; i++) {
  var { val: second } = i ? read(second) : { val: { v: outer.p } };
}
use(second.m.fround(1.25));`;
  const edited = source.replace('i ? read(first) : { val: { v: inner.k } }', 'inner.k')
    .replace('i ? read(second) : { val: { v: outer.p } }', 'outer.p');
  const { ast } = await transformFromAstAsync(await parseWithoutPositions(source), source, config);
  findNode(ast.program.body, node => {
    if (node.type === 'VariableDeclarator' && node.init?.type === 'ConditionalExpression') {
      node.init = node.init.alternate.properties[0].value.properties[0].value;
    }
    return false;
  });
  const again = await transformFromAstAsync(ast, edited, config);
  const fresh = await transformFromAstAsync(await parseWithoutPositions(edited), edited, config);
  checkTruthy(`${ method }/moved member of a tree without positions is served`, /math[./]fround/.test(fresh.code));
  check(`${ method }/moved member of a tree without positions`, again.code, fresh.code);
}

// A rewritten pattern splits its declaration and moves the constructor captured beside it, along with the class that
// reads it. No span leads back to either in such a tree, and the static method is still served.
for (const [name, capture] of [['alias', 'Array'], ['heritage', 'class extends Array {}']]) {
  const source = `const { parse } = JSON, C = ${ capture }, Reader = class { list = C.from([1]); }; `
    + 'export function patch(value) { globalThis.Array = value; } export { parse, Reader };';
  const { code } = await transformFromAstAsync(await parseWithoutPositions(source), source, { ...base, cloneInputAst: false, plugins: [[plugin, options]] });
  checkTruthy(`${ name } beside a rewritten pattern of a tree without positions`, /array\/from/.test(code));
}

// The write moves with the class when the pattern splits the declaration.
// The reader can run before either writer, even without source positions.
for (const other of ['', 'export function replace(value) { globalThis.Array = value; }']) {
  const source = `${ other } export function install(value) { const { parse } = JSON, C = class { static stored = (globalThis.Array = value); }; `
    + 'return C; } export function read(xs) { return Array.from(xs); }';
  const { code } = await transformFromAstAsync(await parseWithoutPositions(source), source, { ...base, cloneInputAst: false, plugins: [[plugin, options]] });
  checkTruthy(`global store in a moved field without positions/additional writer: ${ !!other }`, /array\/from/.test(code));
}

// A previous pass moved the reference to Bag into the constructor and removed the field.
{
  const source = 'class Bag extends Array { debug = Bag.name; constructor(...a) { super(...a); Bag.of = () => 31; } } export const r = Bag.of(6)[0];';
  const { code } = await transformAsync(source, {
    ...base,
    passPerPreset: true,
    presets: [
      () => ({ plugins: [lowering('class-properties')] }),
      () => ({ plugins: [[plugin, options], lowering('modules-commonjs')] }),
    ],
  });
  check('a removed field containing a reference to its class', execute(code).exports.r, 6);
}

// Another plugin builds member nodes without positions. The class stored right before the read still owns it, so the
// output needs no native static.
{
  const source = 'export function patch(value) { globalThis.self = value; } '
    + 'export function read(x) { globalThis.Array = class { static from() { return [9]; } }; return self.Array.from(x); }';
  const ast = await parseAsync(source, base);
  t.traverseFast(ast, node => {
    if (node.type === 'MemberExpression') node.start = node.end = node.loc = null;
  });
  const { code } = await transformFromAstAsync(ast, source, { ...base, cloneInputAst: false, plugins: [[plugin, options]] });
  check('member without a position after its constructor is replaced', /array\/from/.test(code), false);
}

// A sibling plugin edits the tree at the exit of the program, within the same transform: each loop that reads its
// own variable becomes a plain declaration, its argument node renamed in place and its call node moved, and the
// reader after the loops is put anew. What the loops marked before the edit is judged anew, and the static method
// behind the chain is served as when the sibling has run alone first.
function foldSelfReadingLoops() {
  return {
    visitor: {
      Program: {
        exit(program) {
          const statements = program.get('body');
          for (const loop of statements) {
            if (!loop.isForStatement()) continue;
            const [original] = loop.node.body.body;
            const declaration = t.cloneNode(original, true);
            const { consequent: call, alternate } = original.declarations[0].init;
            call.arguments[0].name = alternate.properties[0].value.name;
            declaration.declarations[0].init = call;
            loop.replaceWith(declaration);
          }
          const reader = statements.at(-1);
          reader.replaceWith(t.cloneNode(reader.node, true));
        },
      },
    },
  };
}

for (const method of ['usage-global', 'usage-pure']) {
  const source = `function read({ v }) { return v; }
const start = { v: { val: { v: { val: { v: { val: { v: { v: Math } } } } } } } };
for (let i = 0; i < 2; i++) {
  var { val: first } = i ? read(first) : { val: start };
}
for (let i = 0; i < 2; i++) {
  var { val: second } = i ? read(second) : { val: first };
}
for (let i = 0; i < 2; i++) {
  var { val: third } = i ? read(third) : { val: second };
}
use(third.v.v.fround(1.25));`;
  const ours = [plugin, { ...options, method }];
  const together = await transformAsync(source, { ...base, plugins: [foldSelfReadingLoops, ours] });
  const folded = await transformAsync(source, { ...base, plugins: [foldSelfReadingLoops] });
  const apart = await transformAsync(folded.code, { ...base, plugins: [ours] });
  checkTruthy(`${ method }/loops folded by a sibling are served`, /math[./]fround/.test(apart.code));
  check(`${ method }/loops folded by a sibling within the same transform`, together.code, apart.code);
}

// A later exit may really introduce code; the repeated-exit guard must still serve it.
{
  let exits = 0;
  const { code } = await transformAsync('const keep = 1;', { ...base, plugins: [[plugin, options], () => ({ visitor: { Program: { exit(p) {
    if (exits++ !== 0) return;
    const callee = t.memberExpression(t.identifier('Promise'), t.identifier('withResolvers'));
    const assignment = t.assignmentExpression('=', t.identifier('result'), t.callExpression(callee, []));
    p.pushContainer('body', t.expressionStatement(assignment));
    p.requeue();
  } } } })] });
  checkTruthy('second-exit helper is served', code.includes('@core-js/pure/actual/promise/with-resolvers'));
  check('second-exit helper runtime', typeof execute((await transformAsync(code, { ...base, plugins: [lowering('modules-commonjs')] })).code).result.resolve, 'function');
}

// A function introduced after the census can write a typed parameter through an assertion.
{
  const config = { ...base, filename: 'helper.ts', parserOpts: { plugins: ['typescript'] } };
  const helper = await parseAsync('function read(u: number[]) { ++(u as any); return [u.at(0), [6].at(-1)]; }', config);
  function append() {
    return { visitor: { Program: { exit(p) { p.pushContainer('body', helper.program.body); } } } };
  }
  const { code } = await transformAsync('0;', { ...config, plugins: [append, [plugin, options]] });
  checkTruthy('introduced update leaves the numeric call intact', code.includes('u.at(0)'));
  checkTruthy('introduced array still gets its method', code.includes('/array/instance/at'));
}

// scope.push must append to the live body after our ref merge or dead-ref pruning.
for (const source of ['result = receiver().at(0);', 'result = globalThis.window?.Array.from(xs);']) {
  const { code } = await transformAsync(source, { ...base, plugins: [() => ({ pre(file) {
    file.scope.push({ id: t.identifier('foreign') });
  } }), [plugin, options], () => ({ visitor: { Program: { exit(p) {
    const id = p.scope.generateUidIdentifier('late');
    p.scope.push({ id, init: t.numericLiteral(23) });
    p.pushContainer('body', t.expressionStatement(t.assignmentExpression('=', t.identifier('result'), id)));
  } } } }), lowering('modules-commonjs')] });
  check(`late scope.push/${ source }`, execute(code, { xs: [1], receiver: () => [1] }).result, 23);
}

// Reserved imports have no declaration before flush; user bindings still take priority.
// These are the three selection slots from the decided-selections complexity case.
{
  const source = `const _Map = 17;
const m = typeof Map !== 'undefined' ? Map : Legacy;
const p = typeof Promise !== 'undefined' ? Promise.resolve(1) : Iterator.from([]);
const call = (typeof Symbol === 'function' && box.run)(3);
function shadow(_Map) { return _Map.groupBy; }
result = [_Map, m.groupBy([1], x => x).get(1)[0], typeof p.then, call, shadow({ groupBy: 23 })];`;
  const { code } = await transformAsync(source, { ...base, plugins: [[plugin, options], lowering('modules-commonjs')] });
  checkDeep('pending imports retain hints and user shadows', execute(code, {
    Map: undefined,
    Promise: undefined,
    Symbol: undefined,
    box: { run: value => value + 2 },
  }).result, [17, 1, 'function', 5, 23]);
}

finish();
