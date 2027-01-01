// Printing must preserve grammar roles and type/import metadata, including without a rewrite.
/* eslint-disable max-depth -- Cross syntax/host/stage axes without hiding failures behind shared state. */
import { createTestDirectory } from '../transpiler-differential/temporary-directory.mjs';
import { parse } from 'oxc-parser';
import { runInNewContext } from 'node:vm';
import { mock } from 'node:test';
import { createRequire } from 'node:module';
import { LEAST_UPPER_BOUND, TraceMap, originalPositionFor } from '@jridgewell/trace-mapping';
import { rolldown } from 'rolldown';
import { transform } from 'rolldown/experimental';
import { printProgram } from '../../packages/core-js-unplugin/internals/print.js';
import createPlugin from '../../packages/core-js-unplugin/internals/plugin.js';
import { createChecker, nodePath, parseChecked } from '../polyfill-provider/harness.mjs';
import { commentSignature, strip } from './structural.mjs';
import { runInWorker } from '../transpiler-differential/realm-runner.mjs';

const { check, checkDeep, checkTruthy, fail, finish } = createChecker('printer-boundaries');
const require = createRequire(import.meta.url);
const options = { version: '4.0', targets: { ie: 11 } };
const execute = $({ quiet: true, timeout: 60_000 });
const typed = [
  ['type-import-options', 'export type Value = typeof import("pkg", { with: { "resolution-mode": "import" } }).default;'],
  ['enum-key', 'enum Kind { [`value`] = 2 }'],
  ['static-index', 'class Bag { static readonly [key: string]: number; }'],
  ['method-order', `declare class Base { protected static make(): void; }
    abstract class Box extends Base { protected abstract read(): number; public abstract get size(): number; protected static override make() {} }`],
  ['decorated-method', 'class Base { static make() {} } class Box extends Base { @dec public static override make() {} @dec private static async *rows() { yield 1; } }'],
  ['export-instantiation', 'export default (function hidden<T>(x: T) { return x; })<number>;'],
  ['export-assertion', 'export default (function hidden() {}) as Function;'],
  ['nested-type-import', 'export type Value = import("pkg", { with: { "resolution-mode": "import" } }).Box<import("next", { with: { "resolution-mode": "require" } }).Value>;'],
  [
    'cast-binary-left',
    `export const a = 1 + (x as number) * 2;
    export const b = 1 + (x satisfies number) * 2;
    export const c = 2 < (0 as number) + 1;
    export const d = f((x as Foo) < a, b > c);`,
  ],
  [
    'new-wrapped-callee',
    `export const a = new (ctors.get("a")!)();
    export const b = new (tag()\`x\`)();
    export const c = new (import("./m.js"))();
    export const d = new (import("./m.js").default)();`,
  ],
  [
    'postfix-comment-newline',
    `export function f(x: any) { return (x // trailing\n)++; }
    export function g(x: any) { return ((x) // trailing\n)++; }
    export function g2(x: any) { return (x // trailing\n) /* between */ ++; }
    export function g3(x: any) { return (x /* inline */ // trailing\n)++; }
    export function g4(x: any) { return (x /* single */\n)++; }
    export function h(x: any) { return (x /* a\nb */)--; }
    export function k(x: any) { return (x // trailing\n)!; }
    export function k2(x: any) { return ((x) // trailing\n)!; }
    export const r = (x // trailing\n) as number;
    export const r2 = ((x) // trailing\n) as number;
    export const s = (x // trailing\n) satisfies number;
    export const s2 = ((x) // trailing\n) satisfies number;`,
  ],
];
const phases = [
  ['deferred', 'import defer * as ns /* tail */ from "pkg"; export const read = () => ns.value;'],
  ['source', 'import source wasm /* tail */ from "pkg"; export { wasm };'],
  ['dynamic', 'export const read = () => import.defer("pkg"); export const bytes = () => import.source("pkg");'],
  ['eager-control', 'import value /* tail */ from "pkg"; export const read = () => import("pkg", { with: { type: "json" } });'],
];
const scripts = [
  ['let-member', 'var let = [0]; (let[0] = 7); result = let[0];', 7],
  ['let-sealed-member', 'var let = [0]; (let)[0] = 7; result = let[0];', 7],
  ['let-loop', 'var let; for ((let) of [7]) ; result = let;', 7],
  ['async-loop', 'var async; for ((async) of [7]) ; result = async;', 7],
  ['let-in', 'var let = []; for ((let)[0] in { value: 1 }) ; result = let[0];', 'value'],
  ['let-call-control', 'var let = () => 7; result = let();', 7],
  ['nested-let-member', 'function read() { var let = [0]; (let[0] = 7); return let[0]; } result = read();', 7],
  ['bare-let-control', 'var let = 7; let; result = let;', 7],
  ['async-in-control', 'var async; for (async in { value: 1 }) ; result = async;', 'value'],
  ['let-for-init', 'var let = [0]; for ((let)[0] = 7; false; ) {} result = let[0];', 7],
  ['let-postfix-update', 'var let = [7]; (let[0])++; result = let[0];', 8],
];
const exports = [
  ['named-function', 'export default (function hidden() { return [7].at(0); }); export const r = typeof hidden;', 'undefined'],
  ['named-class', 'export default (class Hidden { read() { return [7].at(0); } }); export const r = typeof Hidden;', 'undefined'],
  ['same-name', 'const same = 7; export default (function same() { return [7].at(0); }); export const r = same;', 7],
  ['logical', 'export default (function hidden() { return [7].at(0); }) || 0; export const r = typeof hidden;', 'undefined'],
  ['conditional', 'export default (class Hidden {}) ? [7].at(0) : 0; export const r = typeof Hidden;', 'undefined'],
  ['member', 'export default (function hidden() { return [7].at(0); }).name; export const r = typeof hidden;', 'undefined'],
  ['call', 'export default (function hidden() { return [7].at(0); })(); export const r = typeof hidden;', 'undefined'],
  ['declaration-control', 'export default function visible() { return [7].at(0); } export const r = typeof visible;', 'function'],
  ['new-control', 'export default new (class Hidden {})(); export const r = [7].at(0);', 7],
  ['async-function', 'export default (async function hidden() { return [7].at(0); }); export const r = typeof hidden;', 'undefined'],
  ['generator-function', 'export default (function* hidden() { yield [7].at(0); }); export const r = typeof hidden;', 'undefined'],
  ['module-async-loop', 'let async; for ((async) of [7]) ; export const r = [async].at(0);', 7],
  ['sequence', 'export default (function hidden() {}, [7].at(0)); export const r = typeof hidden;', 'undefined'],
  ['tag', 'export default (function hidden() { return [7].at(0); })``; export const r = typeof hidden;', 'undefined'],
  ['binary', 'export default (class Hidden {}) === 0; export const r = [typeof Hidden].at(0);', 'undefined'],
  ['unary-control', 'export default typeof function hidden() {}; export const r = [typeof hidden].at(0);', 'undefined'],
  ['arrow-object', 'const read = () => ({ value: 7 } || {}); export const r = [read().value].at(0);', 7],
  ['arrow-new-control', 'const read = () => new (class {})(); export const r = [typeof read()].at(0);', 'object'],
];
const directory = await createTestDirectory('printer-boundaries-');
let serial = 0;
try {
  for (const [label, source, tokens] of [
    [
      'template interpolation',
      // eslint-disable-next-line no-template-curly-in-string -- this is source text for the printer
      'const a = 3; export const t = `a${/*before*/ (a /*inner*/) /*outside*/}b${a /*tail*/}`;',
      ['`a${', '/*before*/', 'a', '/*inner*/', '/*outside*/', '}b${', 'a', '/*tail*/', '}`'],
    ],
    [
      'default and namespace import',
      'import /*before*/ d /*default*/, /*namespace*/ * as n from "pkg"; export { d, n };',
      ['import', '/*before*/', 'd', '/*default*/', '/*namespace*/', '*', 'as n', 'from'],
    ],
  ]) {
    let text = `${ source }\nArray.from([]);`;
    for (const stage of ['pre', 'post']) {
      text = createPlugin({ ...options, method: 'usage-pure' }).transform(text, '/comments.mjs', stage)?.code ?? text;
      // Start after generated imports. Each later token belongs to the same syntactic slot.
      let start = text.indexOf(tokens[0] === 'import' ? '/*before*/' : tokens[0]);
      for (const token of tokens.slice(tokens[0] === 'import' ? 1 : 0)) {
        const at = text.indexOf(token, start);
        checkTruthy(`${ label }/${ stage }/${ token }`, at !== -1);
        start = at + token.length;
      }
      const parsed = await parse('/comments.mjs', text);
      check(`${ label }/${ stage }/parses`, parsed.errors.length, 0);
      checkDeep(
        `${ label }/${ stage }/comments`,
        parsed.comments.map(comment => comment.value.trim()),
        tokens.filter(token => token.startsWith('/*')).map(token => token.slice(2, -2)),
      );
    }
  }
  const babel = require('@babel/core');
  const lowerPattern = require('@babel/plugin-transform-destructuring');
  const lowerSpread = require('@babel/plugin-transform-object-rest-spread');
  const stripTypes = require('@babel/plugin-transform-typescript');
  {
    const input = 'for (const {\n// core-js-disable-next-line\nat,\n} of rows) use(at);';
    const plugin = createPlugin({ ...options, method: 'usage-global' });
    const single = plugin.transform(input, '/idle.mjs')?.code ?? input;
    check('single pass keeps the loop key directive in place', /\/\/ core-js-disable-next-line\s+at\b/.test(single), true);
    const pre = plugin.transform(input, '/idle.mjs', 'pre')?.code ?? input;
    const lowered = (await babel.transformAsync(pre, { configFile: false, babelrc: false, plugins: [lowerPattern] })).code;
    const post = plugin.transform(lowered, '/idle.mjs', 'post')?.code ?? lowered;
    check('paired lowering keeps the same loop read native', /es\.(?:array|string)\.at["']/.test(post), false);
    check('paired lowering retains one directive on the native read', post.match(/core-js-disable-/g)?.length, 1);
  }
  for (const method of ['usage-global', 'usage-pure']) {
    const plugin = createPlugin({ ...options, method });
    for (const gap of ['', '\n']) {
      const id = '/gap.ts';
      const source = `const obj = { a: 1 };\n// core-js-disable-next-line\n${ gap
      }export const copy = { ...obj };\nexport const witness = (obj.run<number>)?.(1);`;
      const pre = plugin.transform(source, id, 'pre')?.code ?? source;
      const lowered = (await babel.transformAsync(pre, {
        configFile: false,
        babelrc: false,
        filename: id,
        retainLines: true,
        assumptions: { setSpreadProperties: true },
        plugins: [stripTypes, [lowerSpread, { useBuiltIns: true }]],
      })).code;
      const post = plugin.transform(lowered, id, 'post')?.code ?? lowered;
      const entry = method === 'usage-global' ? 'modules/es.object.assign' : 'actual/object/assign';
      check(`${ method }/spread opt-out gap=${ gap.length }`, post.includes(entry), Boolean(gap));
      check(`${ method }/spread directive count=${ gap.length }`, post.match(/core-js-disable-/g)?.length, 1);
    }
    if (method === 'usage-pure') {
      for (const original of ['Promise', 'globalThis.Promise', 'Array.from']) {
        const source = `for (const { resolve } of [${ original }, // core-js-disable-line\n${ original }]) use(resolve);`;
        const code = plugin.transform(source, '/slot.mjs', 'single')?.code ?? source;
        const { program, comments } = parseChecked('/slot.mjs', code);
        const { elements } = program.body.find(node => node.type === 'ForOfStatement').right;
        const directive = comments.find(comment => comment.value.trim() === 'core-js-disable-line');
        checkTruthy(`line directive stays between both reads of ${ original }`, elements[0].end <= directive.start && directive.end <= elements[1].start);
      }
    }
    for (const [label, header] of [
      ['for-of', 'for (const PATTERN of [Object]) sink(groupBy, fromEntries);'],
      ['classic', 'for (let PATTERN = Object; condition; ) sink(groupBy, fromEntries);'],
    ]) {
      const pattern = '{\n// core-js-disable-next-line\ngroupBy,\nfromEntries,\n}';
      const source = header.replace('PATTERN', pattern);
      const pre = plugin.transform(source, '/loop.mjs', 'pre')?.code ?? source;
      const lowered = (await babel.transformAsync(pre, {
        configFile: false,
        babelrc: false,
        filename: '/loop.mjs',
        plugins: [lowerPattern],
      })).code;
      const post = plugin.transform(lowered, '/loop.mjs', 'post')?.code ?? lowered;
      const result = await parse('/loop.mjs', post);
      const imports = result.program.body.filter(node => node.type === 'ImportDeclaration').map(node => node.source.value);
      const labelBase = `${ method }/loop directive/${ label }`;
      check(`${ labelBase }/disabled`, imports.some(value => value.endsWith('group-by')), false);
      check(`${ labelBase }/enabled`, imports.some(value => value.endsWith('from-entries')), true);
      const directives = result.comments.filter(comment => comment.value.includes('core-js-disable-'));
      // In pure for-of the loop also builds a mirror with its own native Object.groupBy read.
      // The lowered head and the mirror each keep one directive on the access they own.
      if (method === 'usage-pure' && label === 'for-of') {
        check(`${ labelBase }/native mirror read`, /core-js-disable-next-line\s+groupBy: Object\.groupBy/.test(post), true);
        check(`${ labelBase }/lowered head read`, /core-js-disable-next-line\s+const groupBy = _ref\.groupBy/.test(post)
          || /\b_ref\.groupBy\s*\/\/ core-js-disable-line/.test(post), true);
        check(`${ labelBase }/one directive per native read`, directives.length, 2);
      } else check(`${ labelBase }/single directive`, directives.length, 1);
      const added = post.replace('sink(groupBy, fromEntries);', '{\nObject.hasOwn({}, "x");\n}');
      const again = plugin.transform(added, '/loop.mjs', 'post')?.code ?? added;
      check(`${ labelBase }/new body use stays enabled`, again.includes(method === 'usage-pure' ? '/object/has-own' : 'es.object.has-own'), true);
    }
    for (const [label, pattern, values] of [
      ['literal', '{ KEY "groupBy": f,\nfromEntries }', '[Object]'],
      ['computed', '{ KEY ["groupBy"]: f,\nfromEntries }', '[Object]'],
      ['array', '[{ KEY groupBy: f,\nfromEntries }]', '[[Object]]'],
      ['array rest', '[...[{ KEY groupBy: f,\nfromEntries }]]', '[[Object]]'],
      ['assignment', '{ KEY groupBy: f,\nfromEntries }', '[Object]'],
    ]) {
      const directive = label === 'computed'
        ? '/* docs mention core-js-disable-next-line\n * core-js-disable-next-line custom implementation */'
        : '// core-js-disable-next-line custom implementation';
      const head = pattern.replace('KEY ', `\n${ directive }\n`);
      const start = label === 'assignment' ? 'let f, fromEntries; for (' : 'for (const ';
      const input = `${ start }${ head } of ${ values }) sink(f, fromEntries);\nObject.hasOwn(obj, "a");`;
      const pre = plugin.transform(input, '/loop.mjs', 'pre')?.code ?? input;
      const lowered = (await babel.transformAsync(pre, { configFile: false, babelrc: false, plugins: [lowerPattern] })).code;
      const post = plugin.transform(lowered, '/loop.mjs', 'post')?.code ?? lowered;
      const imports = parseChecked('/loop.mjs', post).program.body.filter(n => n.type === 'ImportDeclaration').map(n => n.source.value);
      const name = `${ method }/loop key/${ label }`;
      check(`${ name }/disabled groupBy`, imports.some(id => id.includes('group-by')), false);
      check(`${ name }/enabled hasOwn`, imports.some(id => id.includes('has-own')), true);
      check(`${ name }/directive explanation`, post.includes('custom implementation'), true);
      if (label === 'computed') check(`${ name }/quoted directive`, post.includes('docs mention core-js-disable-next-line'), true);
    }
  }
  for (const [label, loop] of [
    ['declaration', 'for (const { at /* key */: method, length } of [[1]]) use(method, length);'],
    ['assignment', 'let method; for ({ at /* key */: method } of [[1]]) ;'],
    ['nested', 'for (const { row: { at /* key */: method } } of [box]) use(method);'],
    ['braced', 'for (const { row: { at /* key */: method } } of [box]) { use(method); }'],
    ['native', 'for (const { custom /* key */: value } of [box]) use(value);'],
  ]) {
    let code = `${ loop } /* after */\nuse(0);`;
    const expected = commentSignature(parseChecked('input.mjs', code).comments);
    for (const stage of ['pre', 'post']) {
      code = createPlugin({ ...options, method: 'usage-pure' }).transform(code, '/input.mjs', stage)?.code ?? code;
      checkDeep(`relocated head/${ label }/${ stage }`, commentSignature(parseChecked('input.mjs', code).comments), expected);
    }
  }

  for (const [label, body, order] of [
    ['bare', '/* body */ a;', ['source', 'body', 'key', 'residual', 'after']],
    ['braced', '{ /* body */ a; }', ['source', 'key', 'residual', 'body', 'after']],
  ]) {
    let code = `for (const { at /* key */: a, length /* residual */ } of /* source */ [[1]]) ${ body } /* after */`;
    for (const stage of ['pre', 'post']) {
      code = createPlugin({ ...options, method: 'usage-pure' }).transform(code, '/input.mjs', stage)?.code ?? code;
      const { comments } = parseChecked('input.mjs', code);
      checkDeep(`loop binding ownership/${ label }/${ stage }`, comments.map(comment => comment.value.trim()), order);
    }
  }
  for (const [label, source, order] of [
    ['nested loop', 'for (const { y: { at /* key */: fn }, length } of /* source */ [box]) { /* body */ fn; }', ['source', 'key', 'body']],
    ['nested default', 'const { y: { at /* key */: fn = /*#__PURE__*/ magic() }, other } = box;', ['key', '#__PURE__']],
  ]) {
    let code = source;
    for (const stage of ['pre', 'post']) {
      code = createPlugin({ ...options, method: 'usage-pure' }).transform(code, '/input.mjs', stage)?.code ?? code;
      const { comments } = parseChecked('input.mjs', code);
      checkDeep(`nested binding ownership/${ label }/${ stage }`, comments.map(comment => comment.value.trim()), order);
    }
  }
  for (const [label, source, next = 'email'] of [
    ['declaration', 'const { name, /* contact */ email } = getUser();'],
    ['awaited declaration', 'async function load() { const { name, // contact\nemail } = await getUser(); }'],
    ['parameter', 'function Card({ name, /* contact */ email }) {}'],
    ['arrow parameter', 'const Card = ({ name, // contact\nemail }) => name;'],
    ['nested property', 'const { name, user: { /* contact */ email } } = getUser();'],
    ['nested directive', 'function Card({ name, user: {\n// @ts-expect-error\nemail } }) {}'],
    ['nested array', 'function Card({ name, list: [/* contact */ email] }) {}'],
    ['nested default', 'const { name, user: { /* contact */ email = 7 } = {} } = getUser();'],
    ['nested rest', 'function Card({ name, user: { id, /* contact */ ...tail } }) {}', '...tail'],
  ]) {
    let code = source;
    for (const stage of ['pre', 'post']) {
      code = createPlugin({ ...options, method: 'usage-pure' }).transform(code, '/input.mjs', stage)?.code ?? code;
      const { comments } = parseChecked('input.mjs', code);
      checkDeep(`moved property comment/${ label }/${ stage }`, comments.map(({ end }) => code.slice(end).trimStart().match(/^(?:\.\.\.)?\w+/u)?.[0]), [next]);
    }
  }
  for (const source of [
    'const { name, email, // contact\n} = getUser();',
    'function Card({ name, email, // contact\n}) {}',
  ]) {
    const { code } = createPlugin({ ...options, method: 'usage-pure' }).transform(source, '/input.mjs');
    checkDeep('last property keeps a complete line comment', parseChecked('input.mjs', code).comments.map(comment => comment.value), [' contact']);
    checkTruthy('last property keeps its trailing comment', /\bemail\s*,?\s*\/\/ contact\s*\}/u.test(code));
  }
  {
    const pattern = '{ length, // eslint-disable-line no-unused-vars\n from,\n} = Array';
    for (const host of ['const PATTERN;', 'export const PATTERN;', 'export let PATTERN;', 'if (cond) var PATTERN;', 'for (var PATTERN;;) break;']) {
      const source = `${ host.replace('PATTERN', pattern) } use(from);`;
      const plugin = createPlugin({ ...options, method: 'usage-pure' });
      const pre = plugin.transform(source, '/input.mjs', 'pre')?.code ?? source;
      const post = plugin.transform(pre, '/input.mjs', 'post')?.code ?? pre;
      const single = createPlugin({ ...options, method: 'usage-pure' }).transform(source, '/input.mjs')?.code ?? source;
      for (const [stage, code] of [['single', single], ['pre', pre], ['pre+post', post]]) {
        checkTruthy(`retained property owns line directive/${ host }/${ stage }`, /\blength[^\S\n]*,?[^\S\n]*\/\/ eslint-disable-line no-unused-vars/u.test(code));
      }
    }
  }
  for (const [label, source, placement] of [
    ['block before extracted property', 'export const { a,\n/* note */ from } = Array;', /\ba\s*\/\* note \*\/\s*\}/u],
    ['multiline block before extracted property', 'export const { a, /* one\ntwo */ from } = Array;', /\ba\s*\/\* one\s+two \*\/\s*\}/u],
    ['optional expression tail', 'arr?.flat?. // gap\n(// inside\n);', /\.call\(arr\)[^\S\n]*\/\/ gap\n\s*\/\/ inside\n\s*;/u],
    ['optional return tail', 'function f(arr) { return arr?.flat?. // gap\n(// inside\n); }', /\.call\(arr\)[^\S\n]*\/\/ gap\n\s*\/\/ inside\n\s*;/u],
  ]) {
    const plugin = createPlugin({ ...options, method: 'usage-pure' });
    const single = plugin.transform(source, '/input.mjs')?.code ?? source;
    const pre = plugin.transform(source, '/input.mjs', 'pre')?.code ?? source;
    const post = plugin.transform(pre, '/input.mjs', 'post')?.code ?? pre;
    const expected = commentSignature(parseChecked('input.mjs', source).comments);
    for (const [stage, code] of Object.entries({ single, pre, post })) {
      checkDeep(`${ label }/${ stage }/comments`, commentSignature(parseChecked('input.mjs', code).comments), expected);
      checkTruthy(`${ label }/${ stage }/placement`, placement.test(code));
    }
  }
  for (const [label, pattern, marker] of [
    ['retained neighbors', 'const { a, MARK\n b, from } = Array;', '// eslint-disable-line no-unused-vars'],
    ['same-line block', 'const { a, MARK includes } = user;', '/* eslint-disable-line no-unused-vars */'],
    ['assigned binding', '({ a, MARK\n from } = Array);', '// eslint-disable-line no-unused-vars'],
    ['nested property', 'const { user: { a, MARK\n b }, includes } = state;', '/* core-js-disable-line */'],
    ['comment run', 'const { a, /* kept */ MARK\n b, from } = Array;', '// core-js-disable-line'],
  ]) {
    const source = pattern.replace('MARK', marker);
    const plugin = createPlugin({ ...options, method: 'usage-pure' });
    const pre = plugin.transform(source, '/input.mjs', 'pre')?.code ?? source;
    const post = plugin.transform(pre, '/input.mjs', 'post')?.code ?? pre;
    const single = plugin.transform(source, '/input.mjs')?.code ?? source;
    for (const [stage, code] of Object.entries({ single, pre, post })) {
      const directive = code.indexOf(marker);
      const line = code.slice(code.lastIndexOf('\n', directive) + 1, directive);
      checkTruthy(`retained line directive/${ label }/${ stage }`, directive !== -1 && /\ba\b/u.test(line));
    }
  }
  {
    const source = 'const f = ({ at, /* label\n * for includes */ includes }) => at; f(globalThis);';
    let code = source;
    for (const stage of ['pre', 'post']) {
      code = createPlugin({ ...options, method: 'usage-pure' }).transform(code, '/input.mjs', stage)?.code ?? code;
      const { comments } = parseChecked('input.mjs', code);
      checkDeep(`block ending beside an extracted binding/${ stage }`, comments.map(({ end }) => code.slice(end).trimStart().split(/\s/u, 1)[0]), ['includes']);
    }
  }
  {
    const source = "const f = ({ includes, /* first */ [/* len */ 'length']: a, /* second */ [/* sz */ 'size']: b }) => includes; f('str');";
    let code = source;
    for (const stage of ['single', 'pre', 'post']) {
      if (stage === 'pre') code = source;
      code = createPlugin({ ...options, method: 'usage-pure' }).transform(code, '/input.mjs', stage)?.code ?? code;
      const { comments } = parseChecked('input.mjs', code);
      checkDeep(`folded parameter key comments/${ stage }`, comments.map(({ end, value }) => [
        value.trim(),
        code.slice(end).trimStart().match(/^(?:\[|["']\w+["'])/u)?.[0],
      ]), [['first', '['], ['len', '"length"'], ['second', '['], ['sz', '"size"']]);
    }
  }
  {
    const source = 'export const a = [1]\n// before dot\n.at(0);\nexport const b = (left || right)\n/* receiver */ ?. /* chain */ [ /* key */ name ];';
    const id = '/input.mjs';
    const plugin = createPlugin({ ...options, method: 'usage-global' });
    const pre = plugin.transform(source, id, 'pre')?.code ?? source;
    const post = plugin.transform(pre, id, 'post')?.code ?? pre;
    const single = plugin.transform(source, id)?.code ?? source;
    for (const [stage, code] of Object.entries({ single, pre, post })) {
      const parsed = parseChecked(id, code);
      checkDeep(`member operator comments/${ stage }`, parsed.comments.map(({ type, value, end }) => [
        type,
        value.trim(),
        code.slice(end).trimStart().match(/^(?:\?\.|\.|\[|\w+)/u)?.[0],
      ]), [['Line', 'before dot', '.'], ['Block', 'receiver', '?.'], ['Block', 'chain', '['], ['Block', 'key', 'name']]);
      const printed = printProgram({ program: parsed.program, comments: parsed.comments, source: code, id }).code;
      const again = parseChecked(id, printed);
      check(`member operator comments/${ stage }/stable`, printProgram({ program: again.program, comments: again.comments, source: printed, id }).code, printed);
    }
  }
  // A header need only be read a bounded number of times when no token gap can hold a comment.
  for (const size of [8, 64]) {
    const source = ['/* header */', ...Array.from({ length: size }, (_, i) => `const v${ i } = obj?.m(x);`)].join('\n');
    const id = '/input.mjs';
    const { program, comments } = parseChecked(id, source);
    const [header] = comments;
    let reads = 0;
    const comment = {
      ...header,
      get start() {
        reads++;
        return header.start;
      },
    };
    const printed = printProgram({ program, comments: [comment], source, id }).code;
    checkTruthy(`compact token gaps/${ size }/header`, printed.includes('/* header */'));
    checkTruthy(`compact token gaps/${ size }/header reads`, reads <= 8);
  }
  // A file header and many moved bindings must not rescan the prefix for each one.
  for (const size of [32, 64]) {
    const functions = Array.from({ length: size }, (_, i) => `export function f${ i }({ at, length }) { return at; }`);
    const source = ['/* license */', ...functions].join('\n');
    const { mock: slices } = mock.method(String.prototype, 'slice');
    try {
      const { code } = createPlugin({ ...options, method: 'usage-pure' }).transform(source, '/input.mjs');
      const scanned = slices.calls.reduce((sum, call) => sum + (call.this === source ? call.result.length : 0), 0);
      checkTruthy(`header and rewritten bindings/${ size }`, code.includes('/* license */') && code.includes('@core-js/pure/actual/instance/at'));
      checkTruthy(`bounded source slices for moved bindings/${ size }`, scanned <= source.length * 4);
    } finally {
      slices.restore();
    }
  }
  for (const [label, source, checkComments, id = '/input.mjs'] of [
    ['nested method calls', 'const x = [1] /* inner */ .slice(/* arg */ 0) /* outer */ .at(0);', /\[1\]\s*\/\* inner \*\/\)\.call\(\w+,\s*\/\* arg \*\/\s*0\)\s*\/\* outer \*\/\)/u],
    ['folded method key', 'const x = arr["a" /* folded */ + "t"](/* index */ 0);', /arr\s*\/\* folded \*\/\)\.call\(arr,\s*\/\* index \*\/\s*0\)/u],
    ['live method key', 'const x = arr[(/*#__PURE__*/ trace(), "at")](/* index */ 0);', /\/\*#__PURE__\*\/\s*trace\(\).*\/\* index \*\/\s*0/su],
    ['live optional method key', 'obj?.[/*#__PURE__*/ makeKey()](1).at(0);', /\[\s*\/\*#__PURE__\*\/\s*makeKey\(\)\s*\]/u],
    ['directive inside optional key', 'obj?.[\n// @ts-expect-error\nmakeKey()\n](1).at(0);', /\[\s*\/\/ @ts-expect-error[^\S\n\r]*\r?\n\s*makeKey\(/u],
    ['bare optional call before method', 'fn?. /* gap */ (/* inside */) /* after */ .at(0);', /\(\s*\/\* gap \*\/\s*\/\* inside \*\/\s*\)\s*\/\* after \*\//u],
    ['optional method before index', 'obj?.flat?.(/* inside */) /* after */ [0];', /\/\* inside \*\/\s*\)?\s*\/\* after \*\/\s*\[0\]/u],
    ['optional iterator', 'const x = obj?./* key */[Symbol.iterator]();', /obj\s*\/\* key \*\/\s*== null.*_getIterator\(obj\)/su],
    ['optional computed method', "const x = arr?./* a *//* b */['flatMap'](_ => [_]);", /arr\s*\/\* a \*\/\s*\/\* b \*\/\s*== null.*_flatMapMaybeArray\(arr\)/su],
    ['asserted optional method', 'const x = (obj?./* key */at as Fn)?./* call */(/* arg */ 0);', /obj\s*\/\* key \*\/\s*== null.*\.call\(obj,\s*\/\* arg \*\/\s*0\)\s*\/\* call \*\//su, '/input.ts'],
    [
      'rebuilt optional receiver keeps its trailing comment',
      'obj?.items.slice(0) /* receiver */ .flat(/* arg */ 1);',
      /\.call\([^,]+,\s*0\)\s*\/\* receiver \*\/\)\.call\([^,]+,\s*\/\* arg \*\/\s*1\)/u,
    ],
    ['continuing optional method', 'const x = obj?.at?./* call */(0) /* receiver */ .at(/* arg */ 0);', /\.call\(obj,\s*0\)\s*\/\* call \*\/\s*\/\* receiver \*\/\).*\/\* arg \*\/\s*0/su],
    ['sole static key', 'const { [ (touch(), /*#__PURE__*/ effect(), "from") ]: from } = Array;', /\/\*#__PURE__\*\/\s*effect\(/u],
    ['sole instance key', 'const { [(/*#__PURE__*/ effect(), "at")]: at } = receiver;', /\/\*#__PURE__\*\/\s*effect\(/u],
    ['replayed lexical key', 'function f(x) { switch (x) { case 0: const k = "from"; case 1: const { [/* key */ k /* end */]: /* binding */ fn } = Array; return fn; } }', /\/\* binding \*\/\s*fn\s*=\s*\(\/\* key \*\/\s*k\s*\/\* end \*\//u],
    ['static callee and argument', 'Array /* recv */ .from /* method */ (/* arg */ xs);', /from\s*\/\* recv \*\/\s*\/\* method \*\/\s*\(\s*\/\* arg \*\/\s*xs/u],
    [
      'comments between optional calls',
      'obj?.slice(/* first */) /* gap1 */ .flat(/* second */) /* gap2 */ .at(/* third */ 0);',
      /\.call\(obj\)\s*\/\* first \*\/\s*\/\* gap1 \*\/\)\.call\(\w+\)\s*\/\* second \*\/\s*\/\* gap2 \*\/\)\.call\(\w+,\s*\/\* third \*\/\s*0\)/u,
    ],
    ['parenthesized function with a line directive', 'export const x = (fn) // eslint-disable-line\n(a.at(0));', /\bfn[^\S\n]*\/\/ eslint-disable-line\n\s*\(/u],
    ['empty call before next member', 'obj?.slice(/* inner */) /* outer */ .flat(1);', /\.call\(obj\)\s*\/\* inner \*\/\s*\/\* outer \*\/\)\.call\(_ref,\s*1\)/u],
    ['callees with line comments', 'globalThis // a\n.Array // b\n.from // c\n(xs);', /_Array\$from\s*\/\/ a\n\s*\/\/ b\n\s*\/\/ c\n\s*\(xs\)/u],
    ['optional call gap before parenthesized argument', 'f?. /* @__PURE__ */ ((side())); g?. /* c */ ((a), b); [1].at(0);', /f\?\. \/\* @__PURE__ \*\/\(side\(\)\).*g\?\. \/\* c \*\/\(a, b\)/su],
    ['empty inner call', 'arr.flat?.(/* empty */).at(0);', /\.call\(arr\)\s*\/\* empty \*\/\s*\)\.call\(/u],
    ['attribution before license', '/* project */\n/*! MIT */\nArray.from([]);', /\/\* project \*\/\s*\/\*! MIT \*\/\s*import/u],
    ['function annotation before license', '/*#__NO_SIDE_EFFECTS__*/\n/*! MIT */\nexport function f() { return Array.from([]); }', /import\b[\S\s]*?\/\*#__NO_SIDE_EFFECTS__\*\/\s*\/\*! MIT \*\/\s*export function/u],
    ['license following multiline trailing comment', '"use strict"; /* one\ntwo */ /*! MIT */\nArray.from([]);', /two \*\/\s*\/\*! MIT \*\/\s*import/u],
    ['license after directive', '"use strict";\n/*! MIT */\nArray.from([]);', /use strict["'];\s*\/\*! MIT \*\/\s*import/u],
    ['directive with trailing note before license', '"use strict"; // keep\n/*! MIT */\nArray.from([]);', /use strict["'];[^\S\n\r]*\/\/ keep\s+\/\*! MIT \*\/\s*import/u],
    ['directive with line pragma before license', '"use strict"; // eslint-disable-line\n/*! MIT */\nArray.from([]);', /use strict["'];[^\S\n\r]*\/\/ eslint-disable-line\s+\/\*! MIT \*\/\s*import/u],
    ['parenthesized receiver', '(arr) /* recv */ .at(/* arg */ 0);', /at\(arr\s*\/\* recv \*\/\)\.call\(arr,\s*\/\* arg \*\/\s*0\)/u],
    ['parenthesized callee', '(arr.at) /* callee */ (/* arg */ 0);', /\/\* callee \*\/\)\.call\(arr,\s*\/\* arg \*\/\s*0\)/u],
    ['asserted callee', '(arr.at as any) /* callee */ (/* arg */ 0);', /\/\* callee \*\/\)\.call\(arr,\s*\/\* arg \*\/\s*0\)/u, '/input.ts'],
    ['optional type arguments', 'arr?.at?. /* type */ <number>(/* arg */ 0);', /\/\* type \*\/\s*\?\.call\(arr,\s*\/\* arg \*\/\s*0\)/u, '/input.ts'],
    ['calls in replayed static key', 'const { [(first(/* one */), second /* callee */ (/* two */), "from")]: from } = Array;', /first\(\s*\/\* one \*\/\s*\),\s*second\s*\/\* callee \*\/\s*\(\s*\/\* two \*\/\s*\)/u],
    ['call argument in replayed instance key', 'const { [(tap(/*#__PURE__*/ effect(/* inside */)), "at")]: at } = receiver;', /tap\(\s*\/\*#__PURE__\*\/\s*effect\(\s*\/\* inside \*\/\s*\)\)/u],
    ['partially folded key', 'const { /* first */ [(/*#__PURE__*/ trace(), "from") /* tail */]: /* binding */ fn } = Array;', /\/\* first \*\/\s*\/\* tail \*\/\s*\/\* binding \*\/\s*fn\b.*\/\*#__PURE__\*\/\s*trace\(/su],
    ['retained property beside an inline block', 'export const { a, /* note */ from } = Array;', /\ba\s*\/\* note \*\/\s*\}/u],
    ['tail without comma', 'const { title, includes = fallback() // one\n// two\n} = user;', /\bincludes\s*\/\/ one\s*\/\/ two\s*=/u],
    ['exported tail without comma', 'export const { from\n/* @license MIT */\n} = (side(), Array);', /\bfrom\s*\/\* @license MIT \*\/\s*=/u],
    ['before computed key', 'const { /* before */ [(/*#__PURE__*/ effect(), "at")]: /* binding */ at } = receiver;', /\/\* before \*\/\s*\/\* binding \*\/\s*at\b.*\/\*#__PURE__\*\/\s*effect\(/su],
    ['before replayed key', 'function f(x) { switch (x) { case 0: const k = "from"; case 1: const { /* before */ [/* key */ k /* end */]: /* binding */ f } = Array; } }', /\/\* before \*\/\s*\/\* binding \*\/\s*f\s*=\s*\(\/\* key \*\/\s*k\s*\/\* end \*\//u],
    ['exported trailing annotation', 'export const { title, includes,\n/*#__PURE__*/\n} = user;', /\bincludes\s*\/\*#__PURE__\*\/\s*=/u],
    ['block comments after retained property', 'export const { a, /* one\ntwo */ /* three */ from } = Array;', /\ba\s*\/\* one\s+two \*\/\s*\/\* three \*\/\s*\}/u],
    ['block before extracted middle property', 'export const { a, /* one\ntwo */ /* note */ from, b } = Array;', /\/\* one\s+two \*\/\s*\/\* note \*\/\s*from\s*=.*\ba, b\b/su],
    [
      'inline next-line directive before extracted middle property',
      'export const { a, /* one\ntwo */ /* core-js-disable-next-line */ from, b = xs.at(0) } = Array;',
      /\/\* core-js-disable-next-line \*\/ from\s*=.*\bb\s*=\s*_at\(xs\)/su,
    ],
    ['tail inside a typed pattern', 'export const { a, /* one\ntwo */ /* note */ from }: any = Array;', /\ba\s*\/\* one\s+two \*\/\s*\/\* note \*\/\s*\}: any/u, '/input.ts'],
    [
      'multiline empty optional call before a binary operand',
      'export const x = obj?.flat?.(// inside\n) /*#__PURE__*/ + foo();',
      /\.call\(obj\s*\/\/ inside\s*\)\s*\/\*#__PURE__\*\/\)\s*\+ foo\(\)/u,
    ],
    ['empty optional call before a call', 'export const x = obj?.flat?.(/* inside */) /* after */ (1);', /\/\* inside \*\/\s*\/\* after \*\/\s*\(1\)/u],
    ['assigned trailing annotation', 'let includes; ({ includes, /* one */\n/*#__PURE__*/\n} = [1]);', /\bincludes\s*\/\* one \*\/\s*\/\*#__PURE__\*\/\s*=/u],
    ['asserted assignment tail', '({ includes: /* binding */ (slot.fn as Fn),\n/*@__PURE__*/\n} = user);', /\bFn\s*\/\*@__PURE__\*\/\s*\)\s*=/u, '/input.ts'],
    ['parameter tail', 'function f({ title, includes,\n// last\n}) { return includes; }', /\bincludes\s*\/\/ last\s*=/u],
    ['nested array tail', 'const [{ includes,\n// last\n}] = [user];', /\bincludes\s*\/\/ last\s*=/u],
    ['default tail', 'const { includes = fallback(), // one\n// two\n} = user;', /\bincludes\s*\/\/ one\s*\/\/ two\s*=/u],
    ['remaining property tail', 'const { includes, title, // one\n// two\n} = user;', /\btitle\s*\/\/ one\s*\/\/ two\s*\}/u],
    ['trailing comment run', 'const { title, includes, // first\n // second\n} = user;', /\bincludes\s*\/\/ first\s*\/\/ second\s*=/u],
    ['folded parameter key', 'function f({ at, [/* c1 */ "len" + /* c2 */ "gth" /* c3 */]: len }) { return [at, len]; }', /\/\* c1 \*\/\s*\/\* c2 \*\/\s*"length"\s*\/\* c3 \*\//u],
  ]) {
    const plugin = createPlugin({ ...options, method: 'usage-pure' });
    const single = plugin.transform(source, id)?.code ?? source;
    const pre = plugin.transform(source, id, 'pre')?.code ?? source;
    const post = plugin.transform(pre, id, 'post')?.code ?? pre;
    function lineComments(text) {
      return parseChecked(id, text).comments.filter(comment => comment.type === 'Line').map(comment => comment.value);
    }
    checkDeep(`rewritten comments/${ label }/line contents`, lineComments(single), lineComments(source));
    checkTruthy(`rewritten comments/${ label }`, checkComments.test(single));
    checkDeep(`rewritten comments/${ label }/pre`, pre, single);
    checkDeep(`rewritten comments/${ label }/post`, post, single);
  }
  for (const pattern of [
    '{ a, /* core-js-disable-next-line */ from, b = ENABLED }',
    '{ a, /* reason\ncore-js-disable-next-line */ from = xs.at(0), b = ENABLED }',
  ]) {
    const source = `export const ${ pattern } = Array;\nexport const next = DISABLED;`;
    const plugin = createPlugin({ ...options, method: 'usage-pure' });
    const pre = plugin.transform(source, '/split.mjs', 'pre')?.code ?? source;
    const input = pre.replace('ENABLED', 'ys.at(0)').replace('DISABLED', 'zs.at(0)');
    const post = plugin.transform(input, '/split.mjs', 'post')?.code ?? input;
    parseChecked('/split.mjs', post);
    checkTruthy(`split directive/retained property/${ pattern }`, post.includes('_at(ys).call(ys, 0)'));
    checkTruthy(`split directive/next statement/${ pattern }`, post.includes('zs.at(0)'));
  }
  {
    const source = 'let at; ({ /* before */ [(/*#__PURE__*/ effect(), "at")]: /* binding */ at } = receiver);';
    const plugin = createPlugin({ ...options, method: 'usage-pure' });
    const single = plugin.transform(source, '/key.mjs')?.code ?? source;
    const pre = plugin.transform(source, '/key.mjs', 'pre')?.code ?? source;
    const post = plugin.transform(pre, '/key.mjs', 'post')?.code ?? pre;
    for (const [stage, code] of Object.entries({ single, pre, post })) {
      checkTruthy(`assigned key/${ stage }`, /\/\*#__PURE__\*\/\s*effect\(\),\s*\/\* before \*\/\s*\/\* binding \*\/\s*at\s*=/u.test(code));
    }
  }
  {
    const source = 'export function read(user) { const { title, includes,\n/*#__PURE__*/\n} = user; }\n'
      + 'export function keepCall(side) { const { from\n/*#__PURE__*/\n} = (side(), Array); return from; }\n'
      + 'export function annotated(side, array) { (/*#__PURE__*/ side(), array()).at(0); }';
    const plugin = createPlugin({ ...options, method: 'usage-pure' });
    const pre = plugin.transform(source, '/getter.mjs', 'pre')?.code ?? source;
    const post = plugin.transform(pre, '/getter.mjs', 'post')?.code ?? pre;
    const input = path.join(directory, 'getter.mjs');
    await fs.writeFile(input, post);
    const bundle = await rolldown({ input, external: [/^@core-js\//u], logLevel: 'silent' });
    try {
      const { output } = await bundle.generate({ format: 'cjs' });
      const result = {};
      runInNewContext(output[0].code, { exports: result, require });
      let reads = 0;
      result.read({ get includes() { return ++reads; } });
      check('tree shaking keeps the extracted getter after pre+post', reads, 1);
      let calls = 0;
      result.keepCall(() => { calls++; });
      check('tree shaking keeps the initializer effect without a trailing comma', calls, 1);
      let arrays = 0;
      result.annotated(() => { calls++; }, () => {
        arrays++;
        return [3];
      });
      check('tree shaking drops the annotated first call of a sequence', calls, 1);
      check('tree shaking keeps the second call of a sequence', arrays, 1);
    } finally { await bundle.close(); }
  }
  for (const source of [
    'const { title, // display name\n includes, // membership test\n} = user;',
    'function Card({ title, // display name\n includes, // membership test\n}) { return includes; }',
  ]) {
    let code = source;
    for (const stage of ['pre', 'post']) {
      code = createPlugin({ ...options, method: 'usage-pure' }).transform(code, '/input.mjs', stage)?.code ?? code;
      const { comments } = parseChecked('input.mjs', code);
      checkDeep(`last extracted property/${ stage }`, comments.map(({ value, start, end }) => [
        value.trim(),
        value.includes('membership') ? code.slice(0, start).trimEnd().match(/\w+$/u)?.[0] : code.slice(end).trimStart().match(/^\w+/u)?.[0],
      ]), [['display name', 'includes'], ['membership test', 'includes']]);
    }
  }
  {
    let source = 'const { total, sort: { /* column */ field } } = getState();';
    for (const stage of ['pre', 'post']) {
      source = createPlugin({ ...options, method: 'usage-pure' }).transform(source, '/input.mjs', stage)?.code ?? source;
      checkTruthy(`nested property comment/${ stage }`, /\/\* column \*\/\s*field/u.test(source));
    }
  }
  for (const [key, target, expected] of [
    ['"at"', 'method', [['selected', 'method'], ['native', 'other']]],
    ['(/*#__PURE__*/ trace(), "at")', 'slot.method', [['#__PURE__', 'trace'], ['selected', 'slot.method'], ['native', 'other']]],
  ]) {
    let code = `let method, other; ([{ /* selected */ [${ key }]: ${ target } = fallback(), // native\nother }] = [receiver]);`;
    const plugin = createPlugin({ ...options, method: 'usage-pure' });
    for (const stage of ['pre', 'post']) {
      code = plugin.transform(code, '/input.mjs', stage)?.code ?? code;
      const { comments } = parseChecked('input.mjs', code);
      const owners = comments.map(({ value, end }) => [value.trim(), code.slice(end).trimStart().match(/^[\w$.]+/u)?.[0]]);
      checkDeep(`split array binding/${ target }/${ stage }`, owners, expected);
    }
  }
  for (const [source, marker, lang] of [
    ['export default (function sourceName() {});', 'sourceName', 'js'],
    ['import defer * as sourceName from "pkg";', 'sourceName', 'js'],
    ['import * as sourceName from "pkg";', 'sourceName', 'js'],
    ['import source sourceName from "pkg";', 'sourceName', 'js'],
    ['export const xs = [\r\n  ((sourceName.member)())\r\n];', 'sourceName', 'js'],
    ['export const xs = [\r\n  ((root.sourceName)())\r\n];', 'sourceName', 'js'],
    ['abstract class Box { protected abstract sourceName(): void; }', 'sourceName', 'ts'],
    ['class Box { static [sourceName: string]: number; }', 'sourceName', 'ts'],
  ]) {
    const id = `/map.${ lang }`;
    const parsed = await parse(id, source, { lang, preserveParens: true });
    const { code, map } = printProgram({ program: parsed.program, comments: parsed.comments, source, id });
    const before = code.slice(0, code.indexOf(marker)).split('\n');
    const position = originalPositionFor(new TraceMap(map), { line: before.length, column: before.at(-1).length, bias: LEAST_UPPER_BOUND });
    const original = source.slice(0, source.indexOf(marker)).split('\n');
    checkDeep(`map/${ source }`, [position.line, position.column], [original.length, original.at(-1).length]);
  }
  for (const [kind, rows, lang, sourceType] of [
    ['typed', typed, 'ts', 'module'],
    ['phase', phases, 'js', 'module'],
    ['script', scripts, 'js', 'script'],
    ['export', exports, 'js', 'module'],
  ]) for (const [name, source, want] of rows) {
    const id = `/printer-${ name }.${ lang === 'ts' ? 'ts' : sourceType === 'script' ? 'cjs' : 'mjs' }`;
    const parsed = await parse(id, source, { lang, sourceType, preserveParens: true });
    check(`${ name }/input parses`, parsed.errors.length, 0);
    const expected = strip(parsed.program);
    const { code: printed } = printProgram({ program: parsed.program, comments: parsed.comments, source, id });
    const reparsed = await parse(id, printed, { lang, sourceType, preserveParens: true });
    check(`${ name }/print parses`, reparsed.errors.length, 0);
    checkDeep(`${ name }/AST`, strip(reparsed.program), expected);
    checkDeep(`${ name }/comments`, commentSignature(reparsed.comments), commentSignature(parsed.comments));
    if (!reparsed.errors.length) check(
      `${ name }/idempotent`,
      printProgram({
        program: reparsed.program,
        comments: reparsed.comments,
        source: printed,
        id,
      }).code,
      printed,
    );
    const outputs = [['native', source], ['print', printed]];
    for (const method of ['entry-global', 'usage-global', 'usage-pure']) {
      const input = `${ sourceType === 'script' ? '' : 'export {};' }\n${ source }\n${ method === 'entry-global'
        ? sourceType === 'script' ? 'require("core-js/actual/array/at");' : 'import "core-js/actual/array/at";'
        : '[7].at(0);' }`;
      const plugin = createPlugin({ ...options, method });
      let code = input;
      for (const stage of method === 'entry-global' ? ['pre'] : ['pre', 'post']) {
        try {
          const result = plugin.transform(code, id, stage);
          checkTruthy(`${ name }/${ method }/${ stage }/map`, !result || result.code === code || result.map.sourcesContent?.includes(code));
          code = result?.code ?? code;
          const outputAST = await parse(id, code, { lang, sourceType });
          check(`${ name }/${ method }/${ stage }/parses`, outputAST.errors.length, 0);
          if (kind === 'phase') checkDeep(
            `${ name }/${ method }/${ stage }/phases`,
            JSON.stringify(outputAST.program).match(/"phase":"\w+"/g),
            JSON.stringify(expected).match(/"phase":"\w+"/g),
          );
          else if (kind === 'typed') {
            const lowered = await transform('printer.ts', code);
            check(`${ name }/${ method }/${ stage }/lowering`, lowered.errors.length, 0);
          }
          outputs.push([`${ method }/${ stage }`, code]);
        } catch (error) { fail(`${ name }/${ method }/${ stage }`, error.message); }
      }
    }
    if (kind === 'script') for (const [label, code] of outputs) {
      try {
        check(`${ name }/${ label }/runtime`, runInNewContext(`${ code }; result;`, { require }), want);
      } catch (error) { fail(`${ name }/${ label }/runtime`, error.message); }
    }
    else if (kind === 'export') for (const [label, code] of outputs) {
      const file = path.join(directory, `case-${ serial++ }.mjs`);
      await fs.writeFile(file, `${ code }\nexport const effects = [];`);
      check(`${ name }/${ label }/runtime`, await runInWorker(file, { strip: false }), `OK|${ JSON.stringify(want) }|[]`);
    }
  }
  // Host support is independent of parser support. Older Node still runs every AST check above.
  await fs.writeFile(path.join(directory, 'setup.mjs'), 'globalThis.phaseLog = [];');
  await fs.writeFile(path.join(directory, 'lazy.mjs'), 'globalThis.phaseLog.push("loaded"); export const value = 7;');
  await fs.writeFile(path.join(directory, 'empty.wasm'), new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]));
  for (const [phase, flags] of [['defer', ['--js-defer-import-eval']], ['source', []]]) {
    try {
      const probe = `const read = () => import.${ phase }("unused");`;
      await execute`${ nodePath } ${ flags } --input-type=module -e ${ probe }`;
    } catch (error) {
      // Node rejects unsupported syntax with 1 and unknown flags with 9.
      if (error.exitCode !== 1 && error.exitCode !== 9) throw error;
      echo(`printer-boundaries: Node ${ process.versions.node } does not execute import.${ phase }; AST checks remain mandatory`);
      continue;
    }
    // Node parses dynamic defer but its loader can fail even on the native source.
    // Its phase is held by the strict AST checks above; source imports execute both forms.
    for (const dynamic of phase === 'defer' ? [false] : [false, true]) {
      const source = phase === 'defer'
        ? `import './setup.mjs'; ${ dynamic ? 'const ns = await import.defer("./lazy.mjs");' : 'import defer * as ns from "./lazy.mjs";' }
          globalThis.phaseLog.push('before'); globalThis.phaseLog.push(ns.value); console.log(JSON.stringify(globalThis.phaseLog)); [7].at(0);`
        : `${ dynamic ? 'const wasm = await import.source("./empty.wasm");' : 'import source wasm from "./empty.wasm";' }
          console.log(JSON.stringify(wasm instanceof WebAssembly.Module)); [7].at(0);`;
      const want = phase === 'defer' ? '["before","loaded",7]' : 'true';
      for (const method of ['native', 'usage-global', 'usage-pure']) {
        const plugin = method === 'native' ? null : createPlugin({ ...options, method });
        let code = source;
        for (const stage of plugin ? ['pre', 'post'] : ['native']) {
          code = plugin?.transform(code, '/phase.mjs', stage)?.code ?? code;
          const file = path.join(directory, `phase-${ serial++ }.mjs`);
          await fs.writeFile(file, code);
          try {
            const { stdout } = await execute`${ nodePath } ${ flags } ${ file.replaceAll(path.sep, '/') }`;
            check(`${ phase }/${ dynamic }/${ method }/${ stage }/evaluation`, stdout.trim(), want);
          } catch (error) { fail(`${ phase }/${ dynamic }/${ method }/${ stage }/evaluation`, error.message); }
        }
      }
    }
  }
  {
    // TS cast left-operand parens keep arithmetic precedence after type stripping.
    const source = 'export const compute = (x: unknown) => 1 + (x as number) * 2; export const at = [7].at(0);';
    const { code } = createPlugin({ ...options, method: 'usage-global' }).transform(source, '/arith.ts');
    const stripped = await transform('arith.ts', code);
    check('cast-binary-left/strip errors', stripped.errors.length, 0);
    const fn = runInNewContext(`(${ stripped.code.replaceAll(/^import .*$/gm, '').replace('export const compute = ', '').split(';', 1)[0] })`);
    check('cast-binary-left/runtime', fn(3), 7);
  }
  for (const [label, source] of [
    ['non-null', 'export function f(xs: number[]) { return (xs.at(-1) // last\n)!; }'],
    ['double-paren-non-null', 'export function f(xs: number[]) { return ((xs.at(-1)) // last\n)!; }'],
    ['triple-paren-call-pure', 'const r = (((xs.at(0)) // #__PURE__\n))!; register();'],
    ['triple-paren-member-pure', 'const r = (((xs.at) // #__PURE__\n))!; register();'],
    ['single-paren-member-pure', 'const r = (xs.at // #__PURE__\n)!; register();'],
    ['single-paren-call-nextline-pure', 'const r = (xs.at(0)\n// #__PURE__\n)!; register();'],
    ['triple-paren-as-pure', 'const r = (((xs.at(0)) // #__PURE__\n)) as number; register();'],
    ['sequence-nonnull-pure', 'const r = (((a(), xs.at(0)) // #__PURE__\n))!; register();'],
    ['nested-sequence-nonnull-pure', 'const r = ((a(), (b(), xs.at(0)) // #__PURE__\n))!; register();'],
    ['as', 'export function f(xs: number[]) { return (xs.at(-1) // last\n) as number; }'],
    ['satisfies', 'export function f(xs: number[]) { return (xs.at(-1) // last\n) satisfies number; }'],
    ['multiline-block', 'export function f(xs: number[]) { return (xs.at(-1) /* a\nb */)!; }'],
    ['triple-paren-multiline-block', 'const r = (((xs.at(0)) /* a\nb */))!; register();'],
    ['update-nextline-pure', 'const y = [1].at(0); (x\n// #__PURE__\n)++; register();'],
  ]) {
    const out = createPlugin({ ...options, method: 'usage-pure' }).transform(source, '/rewritten-postfix.ts').code;
    check(`rewritten-postfix-comment/${ label }/parse`, (await parse('/rewritten-postfix.ts', out, { sourceType: 'module' })).errors.length, 0);
    if (source.includes('#__PURE__')) {
      check(`rewritten-postfix-comment/${ label }/not-on-next-stmt`, /#__PURE__\s*register\(/u.test(out), false);
      checkTruthy(`rewritten-postfix-comment/${ label }/inside-parens`, /\(.*\/\/ #__PURE__\n\)+\s*(?:!|as number|\+\+);/su.test(out));
    }
    const second = createPlugin({ ...options, method: 'usage-pure' }).transform(out, '/rewritten-postfix.ts')?.code ?? out;
    check(`rewritten-postfix-comment/${ label }/idempotent`, second, out);
  }
  for (const [label, source] of [
    ['yield-comment-inside', 'function* f(x) { yield (/* lead */ (x) // #__PURE__\n); register([1].at(0)); }'],
    ['yield-inline-block-pure', 'function* f(x) { yield (/* lead */ (x) /*#__PURE__*/); register([1].at(0)); }'],
    ['disable-comment-inside', 'const r = ((// core-js-disable-next-line\nxs.at(0)) // #__PURE__\n)!; register([1].at(0));'],
    ['sequence-lead-comment', 'const r = (/* lead */ (a(), xs.at(0)) // #__PURE__\n); register();'],
    ['sequence-lead-tail-pure', 'const v = (/* lead */ A(), B() // #__PURE__\n);\nregister([1].at(0));'],
    ['sequence-double-inline-block', 'const v = (/* lead */ (A(), B()) /*#__PURE__*/); register([1].at(0));'],
    ['sequence-double-inner-lead', 'const v = ((/* n */ A(), B()) /*#__PURE__*/); register([1].at(0));'],
    ['sequence-double-no-lead', 'const v = ((A(), B()) /*#__PURE__*/); register([1].at(0));'],
    ['sequence-optional-call-inner-pure', 'use?.((A(), B() /*#__PURE__*/)); register([1].at(0));'],
    ['sequence-triple-inline-block', 'const v = (/* n */ ((A(), B()) /*#__PURE__*/)); register([1].at(0));'],
    ['sequence-triple-outer-pure', 'const v = (/* n */ ((A(), B())) /*#__PURE__*/); register([1].at(0));'],
    ['sequence-triple-all-gaps', 'const v = (/* a */ (/* b */ (/* c */ A(), B() /* d */) /* e */) /*#__PURE__*/); register([1].at(0));'],
    ['sequence-first-pure-with-tail-note', 'use((/*#__PURE__*/A(), B() // note\n)); register([1].at(0));'],
    ['sequence-outer-pure-inner-paren', 'use((/*#__PURE__*/ (A(), B()) // note\n)); register([1].at(0));'],
    ['member-inline-block-pure', 'export function f(xs: number[]) { const r = (xs.at /*#__PURE__*/)!; register(); return r; }'],
  ]) {
    const out = createPlugin({ ...options, method: 'usage-pure' }).transform(source, '/paren-tail-pure.ts').code;
    check(`paren-tail-pure/${ label }/parse`, (await parse('/paren-tail-pure.ts', out, { sourceType: 'module' })).errors.length, 0);
    if (label === 'sequence-first-pure-with-tail-note') {
      checkTruthy(`paren-tail-pure/${ label }/keeps-pure-on-first-call`, /\(\s*\/\*#__PURE__\*\/\s*A\(\),\s*B\(\)/u.test(out));
    } else if (label === 'sequence-outer-pure-inner-paren') {
      checkTruthy(`paren-tail-pure/${ label }/keeps-inner-paren`, /\/\*#__PURE__\*\/\s*\(A\(\),\s*B\(\)\)/u.test(out));
    } else {
      check(`paren-tail-pure/${ label }/not-on-register`, /#__PURE__(?:\*\/)?\s*register\(/u.test(out), false);
      switch (label) {
        case 'sequence-lead-tail-pure':
          check(`paren-tail-pure/${ label }/no-double-seq-paren`, out.includes('(A(), B())'), false);
          break;
        case 'sequence-double-inner-lead':
          checkTruthy(`paren-tail-pure/${ label }/keeps-outer-paren`, out.includes('((/* n */ A(), B()) /*#__PURE__*/)'));
          break;
        case 'sequence-double-no-lead':
          checkTruthy(`paren-tail-pure/${ label }/keeps-outer-paren`, out.includes('((A(), B()) /*#__PURE__*/)'));
          break;
        case 'sequence-optional-call-inner-pure':
          checkTruthy(`paren-tail-pure/${ label }/keeps-inner-pure`, out.includes('use?.((A(), B() /*#__PURE__*/));'));
          break;
        case 'sequence-triple-inline-block':
          checkTruthy(`paren-tail-pure/${ label }/keeps-triple-paren`, out.includes('((A(), B()) /*#__PURE__*/))'));
          break;
        case 'sequence-triple-outer-pure':
          checkTruthy(`paren-tail-pure/${ label }/keeps-triple-paren`, out.includes('((A(), B())) /*#__PURE__*/)'));
          break;
        case 'sequence-triple-all-gaps':
          checkTruthy(`paren-tail-pure/${ label }/keeps-all-gaps`, out.includes('(/* a */ (/* b */ (/* c */ A(), B() /* d */) /* e */) /*#__PURE__*/)'));
          break;
      }
    }
    const second = createPlugin({ ...options, method: 'usage-pure' }).transform(out, '/paren-tail-pure.ts')?.code ?? out;
    check(`paren-tail-pure/${ label }/idempotent`, second, out);
  }

  // `synthesizeLocs` leaf fast-exit preserves source maps, decorators, TS annotations and CRLF endings.
  for (const [label, source] of [
    ['ts-annotated-leaves', 'export function f(x: number, y: string): number {\r\n  return x + y.length + [1].at(0);\r\n}\r\n'],
    ['decorated-class-crlf', 'class Box {\r\n  @dec value: number = 1;\r\n  read() { return this.value + [1].at(0); }\r\n}\r\nexport { Box };\r\n'],
  ]) {
    const plugin = createPlugin({ ...options, method: 'usage-global' });
    const first = plugin.transform(source, '/leaves.ts');
    checkTruthy(`leaf-locs/${ label }/map`, !!first?.map);
    const second = plugin.transform(first.code, '/leaves.ts')?.code ?? first.code;
    check(`leaf-locs/${ label }/idempotent`, second, first.code);
  }

  // Unplugin preserves `TSParameterProperty` bindings when `neutralizeUnwalkedParamPatterns` unwraps defaults,
  // prunes dead `void Promise` conditionals, and keeps leaked disabled `[Map]` polyfills.
  {
    const purePlugin = createPlugin({ ...options, method: 'usage-pure' });
    const paramOut = purePlugin.transform('class C { constructor(public a: string = "x") { a.at(0); } }', '/param.ts')?.code ?? '';
    check('unwrapped-ts-param-prop/string-at', paramOut.includes('string/instance/at'), true);
    const globalPlugin = createPlugin({ ...options, method: 'usage-global' });
    const voidOut = globalPlugin.transform('const a = Array.from ? 0 : void Promise;', '/void.mjs')?.code ?? '';
    check('dead-conditional/void-promise', voidOut.includes('es.promise.constructor'), false);
    for (const [label, src] of [
      ['leaked-array', '// core-js-disable-next-line\nconst M = [Map];\nuse(M);\nnew M[0]();'],
      ['exported-array', '// core-js-disable-next-line\nconst M = [Map];\nexport { M };\nnew M[0]();'],
    ]) {
      const arrOut = globalPlugin.transform(src, '/arr.mjs')?.code ?? '';
      check(`numeric-disabled-array/${ label }`, arrOut.includes('es.map.constructor'), true);
    }
  }
} finally {
  try {
    await fs.remove(directory);
  } catch (error) {
    console.error(error);
  }
}
finish();
