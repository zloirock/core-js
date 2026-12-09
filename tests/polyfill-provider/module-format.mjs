// Cross-parser tests for the module-format owner: what a file IS (its language fact and the host
// that loads it) and, separately, how the injection is spelled. The two used to be one answer and
// the emission option fed the language half, so asking for `require` output turned an ES module
// into a sloppy script - and every polyfill under an Annex-B shadow went with it.
// Both parsers run every scenario: the CommonJS evidence is spelled in TS-only forms (`export =`,
// `import x = require`) whose node shapes the two dialects have to agree on, and a type-only
// import erases in both, so it decides nothing.
import {
  collectFileCensus,
  collectPlainEntryCensus,
  detectCommonJS,
  hostRequireCallLimit,
  isReusableReceiver,
  isSloppyAtPath,
  moduleFormatReducer,
  moduleFormatMarkers,
  programHasModuleThis,
  programTopLevelIsRealm,
  resolveModuleFormat,
} from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import {
  escapedCtorReferencesReducer,
  mutationShapesReducer,
} from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';
import { moduleIdLanguage } from '../../packages/core-js-polyfill-provider/helpers/path-normalize.js';
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { adapters, createChecker, expectError } from './harness.mjs';

const { check, checkDeep, checkTruthy, finish, runBoth } = createChecker('module-format');

// --- the census: what the body spells ---

// `[source, hasLiveESM, hasCJS]`. one row per shape, and the negatives are the point: a spelling
// the author bound themselves is their own object, and a declaration tsc erases carries nothing
const CENSUS = [
  // proof of a module
  ['import a from "./a"; a();', true, false],
  ['import "./a";', true, false],
  ['export {};', true, false],
  ['export const a = 1;', true, false],
  ['export default 1;', true, false],
  ['export * from "./a";', true, false],
  ['export * as ns from "./a";', true, false],
  ['import.meta.url;', true, false],
  ['function f() { return import.meta.url; }', true, false],
  ['const x = await f();', true, false],
  ['for await (const x of it) g(x);', true, false],
  // erased whole by tsc: no runtime marker, so it proves nothing either way
  ['import type { A } from "./a"; module.exports = 1;', false, true],
  ['import { type A } from "./a"; module.exports = 1;', false, true],
  ['type A = 1; export type { A }; module.exports = 1;', false, true],
  ['export interface I {} module.exports = 1;', false, true],
  ['export declare const q: number; module.exports = 1;', false, true],
  // evidence of CommonJS, at every depth and in every host
  ['module.exports = f;', false, true],
  ['exports.x = 1;', false, true],
  ['exports = {};', false, true],
  ['module["exports"] = f;', false, true],
  ['module.exports = f, init();', false, true],
  ['if (x) { module.exports = f; }', false, true],
  ['(function () { module.exports = f; })();', false, true],
  ['const dep = require("./dep"); dep();', false, true],
  ['const { a } = require("./dep");', false, true],
  ['g(require("./dep"));', false, true],
  ['Object.defineProperty(exports, "x", {});', false, true],
  ['Object.defineProperties(exports, {});', false, true],
  ['Object.defineProperty(module.exports, "x", {});', false, true],
  ['Reflect.defineProperty(exports, "x", {});', false, true],
  ['const p = __dirname + "/x";', false, true],
  ['const p = __filename;', false, true],
  ['const x = 1; export = x;', false, true],
  ['import X = require("./x"); X();', false, true],
  ['export import X = require("./x");', false, true],
  // ... and an AMBIENT declaration binds nothing at runtime, so it shadows nothing: tsc erases it
  // and the read reaches the host's own wrapper name. the positives above pair with these - a
  // census reading the declaration as a binding suppresses the evidence and spells the injection
  // as an `import` into a file that is CommonJS
  ['declare const require: (m: string) => unknown; require("./dep");', false, true],
  ['declare const module: any; module.exports = 1;', false, true],
  ['declare var exports: any; exports.x = 1;', false, true],
  ['declare const __dirname: string; g(__dirname);', false, true],
  ['import type { require } from "./a"; require("./dep");', false, true, 'a type-only import read as a value is the shape under test'],
  // the author bound the name themselves, so the spelling is about their object
  ['let exports = {}; exports.x = 1;', false, false],
  ['const module = { exports: {} }; module.exports = 1;', false, false],
  ['function f(module) { module.exports = 1; }', false, false],
  ['function f(exports) { exports.x = 1; }', false, false],
  ['let require = f; require("./a");', false, false],
  ['const __dirname = "/"; g(__dirname);', false, false],
  // a shadow in ANOTHER scope leaves the top-level spelling alone
  ['function f(module) { module.x = 1; }\nmodule.exports = 1;', false, true],
  // a shadow's reach is its KIND's, not the block it was spelled in: a `var` climbs to the
  // function around it and covers the read below, a `let` stays in its block and covers nothing
  ['function f() { { var module; } module.exports = 1; }', false, false],
  ['function f() { if (x) { var module; } module.exports = 1; }', false, false],
  ['function f() { { let module; } module.exports = 1; }', false, true],
  ['{ var require; }\nrequire("./dep");', false, false],
  ['{ let require; }\nrequire("./dep");', false, true],
  // the kind is spelled on the DECLARATION, one level above the declarator the census visits, and
  // the head shapes are where the two parsers could disagree about what that level is
  ['function f() { for (var module of xs) {} module.exports = 1; }', false, false],
  ['function f() { for (var module = 0;;) {} module.exports = 1; }', false, false],
  ['function f() { switch (x) { case 1: var module; } module.exports = 1; }', false, false],
  ['function f() { try {} catch (e) { var module; } module.exports = 1; }', false, false],
  ['function f() { for (let module of xs) {} module.exports = 1; }', false, true],
  // neither: a dynamic import is legal in a script, and a plain member key is not a read
  ['import("./a").then(g);', false, false],
  ['const o = { module: { exports: 1 } };', false, false],
  ['g();', false, false],
];

for (const [source, hasLiveESM, hasCJS, rejected] of CENSUS) {
  const code = `${ expectError(rejected) }${ source }`;
  runBoth(`census: ${ source.replaceAll('\n', ' ') }`, code, (adapter, prog, label) => {
    const program = prog.node ?? prog;
    checkDeep(label, moduleFormatMarkers(program), { hasLiveESM, hasCJS });
    // Run the entry-mode reducer on an uncached parse so moduleFormatMarkers cannot replay cached markers from the earlier call on the same Program.
    const fresh = adapter.parseAndScope(code);
    const freshProgram = fresh.node ?? fresh;
    const { moduleFormat } = collectFileCensus(freshProgram, [moduleFormatReducer()], { entry: true });
    checkTruthy(`${ label }/entry census produced moduleFormat`, !!moduleFormat);
    checkDeep(`${ label }/entry`, moduleFormatMarkers(freshProgram, moduleFormat), { hasLiveESM, hasCJS });
  });
}

// Format, sequence splitting and TS compensation share the fast entry decision.
for (const [name, source, plain] of [
  ['ordinary ESM', 'import "core-js/actual"; function f(a) { return a.x; } export { f };', true],
  ['await in class method', 'export class C { async f() { await 0; } }', true],
  ['words in comments and strings', 'export const text = "module.exports"; /* require */', true],
  ['mixed inside a function', 'export function f() { module.exports = 1; }', false],
  ['escaped CommonJS spelling', 'export function f() { return r\\u0065quire("x"); }', false],
  ['locally shadowed exports', 'export function f(exports) { exports.x = 1; }', false],
  ['TS syntax under an identifier', 'export const x: number = 1;', false],
  ['minifier entry', 'export {}; (ping(), require("core-js/actual"));', false],
  ['destructuring sequence', 'export {}; let x; (ping(), ({ x } = src));', false],
  ['script goal', 'const x = 1;', false],
]) runBoth(`plain entry: ${ name }`, source, (adapter, prog, label) => {
  const program = prog.node ?? prog;
  let fastFormat;
  const fast = collectPlainEntryCensus(program, facts => { fastFormat = moduleFormatMarkers(program, facts); });
  check(`${ label }/admission`, !!fast, plain);
  check(`${ label }/publication`, !!fastFormat, plain);
  if (plain) {
    const full = collectFileCensus(program, [moduleFormatReducer()], { entry: true });
    checkDeep(`${ label }/format`, fastFormat, moduleFormatMarkers(program, full.moduleFormat));
    checkDeep(`${ label }/sequences`, fast.minifierSequences, []);
  }
});

// The shared census collects late evidence and shadows before publishing the format. Usage
// visits must not memoise the parser's provisional strictness; their results see the final goal.
for (const [name, source, sourceType, hasLiveESM, hasCJS] of [
  ['late CommonJS evidence', 'const box = { value: Map }; function f() { return box.value; } module.exports = f;', 'script', false, true],
  ['late shadow cancels CommonJS evidence', 'module.exports = f; function f() {} const module = {};', 'module', false, false],
  ['late live export overrides CommonJS goal', 'module.exports = 1; export {};', 'module', true, true],
  ['parameter shadow stays scoped', 'function f(module) { module.exports = 1; }', 'module', false, false],
  ['class definition awaits at top level', 'class C extends (await f()) {}', 'module', true, false],
  // The call census consults import bindings even for an ordinary constructor. Its require-shadow
  // check must not memoise the parser's strict goal before the CommonJS verdict is published.
  ['CommonJS call keeps Annex-B scope', '{ function Map() {} } Object.assign = shim; module.exports = new Map();', 'script', false, true],
  ['require block function does not shadow wrapper parameter', '{ function require() {} } const read = require("./dep"); module.exports = read();', 'script', false, true],
  ['nested var require still shadows the loader', '{ var require; } const read = require("./dep"); read();', 'module', false, false],
]) {
  runBoth(`shared format and usage census: ${ name }`, source, (adapter, prog, label) => {
    let format;
    collectFileCensus(prog.node, [
      moduleFormatReducer(moduleFormat => {
        format = resolveModuleFormat({ id: '/probe.js', program: prog.node, moduleFormat });
      }),
      escapedCtorReferencesReducer(),
      mutationShapesReducer(),
      {
        visit(node) {
          if (node === prog.node) check(`${ label }: collection precedes publication`, format, undefined);
        },
        result() {
          check(`${ label }: format precedes usage results`, format.sourceType, sourceType);
          check(`${ label }: strictness sees the published format`, isSloppyAtPath(prog), sourceType === 'script');
          return {};
        },
      },
    ]);
    checkDeep(`${ label }: independent source markers`, format.markers, { hasLiveESM, hasCJS });
  });
}

// `detectCommonJS` is the shorthand over the census, and a module marker vetoes the verdict
runBoth('detectCommonJS: CommonJS body', 'module.exports = 1;', (adapter, prog, label) => {
  check(label, detectCommonJS(prog.node ?? prog), true);
});
runBoth('detectCommonJS: a live import vetoes it', 'import "./a";\nmodule.exports = 1;', (adapter, prog, label) => {
  check(label, detectCommonJS(prog.node ?? prog), false);
});
runBoth('detectCommonJS: a type-only import does not', 'import type { A } from "./a";\nmodule.exports = 1;', (adapter, prog, label) => {
  check(label, detectCommonJS(prog.node ?? prog), true);
});

// --- the id's own answer ---

for (const [id, expected] of [
  ['/a.js', { ts: false, jsx: true, script: false, esm: false }],
  ['/a.JS', { ts: false, jsx: true, script: false, esm: false }],
  ['/a.jsx', { ts: false, jsx: true, script: false, esm: false }],
  ['/a.mjs', { ts: false, jsx: true, script: false, esm: true }],
  ['/a.cjs', { ts: false, jsx: true, script: true, esm: false }],
  ['/a.CJS', { ts: false, jsx: true, script: true, esm: false }],
  // the ts family spends `<` on the legacy angle-bracket cast, so only `.tsx` admits JSX
  ['/a.ts', { ts: true, jsx: false, script: false, esm: false }],
  ['/a.TS', { ts: true, jsx: false, script: false, esm: false }],
  ['/a.tsx', { ts: true, jsx: true, script: false, esm: false }],
  ['/a.mts', { ts: true, jsx: false, script: false, esm: true }],
  ['/a.cts', { ts: true, jsx: false, script: true, esm: false }],
  // a declaration file emits nothing, and an id naming no source at all names no language
  ['/a.d.ts', null],
  ['/a.D.TS', null],
  ['/a.vue', null],
  ['/a', null],
]) {
  checkDeep(`moduleIdLanguage/${ id }`, moduleIdLanguage(id), expected);
}

// --- the verdict ---

// `[label, id, source, declaredSourceType, importStyleOption, sourceType, importStyle]`
const FORMAT = [
  // live module evidence is PROOF and outranks everything, the emission option included
  ['esm body', '/p.js', 'import "./a";', 'module', null, 'module', 'import'],
  ['esm body under a require option', '/p.js', 'import "./a";', 'module', 'require', 'module', 'require'],
  ['esm body in a .cjs', '/p.cjs', 'import "./a";', 'script', null, 'module', 'import'],
  // the option decides the SPELLING and nothing else
  ['cjs body under an import option', '/p.js', 'module.exports = 1;', 'module', 'import', 'script', 'import'],
  ['bare body under a require option', '/p.js', 'g();', 'module', 'require', 'module', 'require'],
  // the extension outranks a body with no module proof, and a declared `module` is a default
  ['cjs extension, cjs body', '/p.cjs', 'module.exports = 1;', 'module', null, 'script', 'require'],
  ['cjs extension, bare body', '/p.cjs', 'g();', 'module', null, 'script', 'require'],
  ['mjs extension, cjs body', '/p.mjs', 'module.exports = 1;', 'module', null, 'module', 'import'],
  // a declared SCRIPT is a statement about the file; a declared module is not
  ['host declared a script', '/p.js', 'g();', 'script', null, 'script', 'require'],
  ['host declared a script with a cjs body', '/p.js', 'module.exports = 1;', 'script', null, 'script', 'require'],
  // a MIXED body spells both, and the emission follows the ESM: a `require` at the top of a file
  // that still imports or exports is a ReferenceError under the only loader that takes the rest of
  // it. Whether a statement will be CONSUMED before the print is not the owner's question - only
  // `entry-global` consumes one, and only a core-js specifier
  ['mixed: an export beside CommonJS', '/p.js', 'export const a = 1;\nrequire("./d");', 'module', null, 'module', 'import'],
  ['mixed: a binding import beside CommonJS', '/p.js', 'import d from "./d";\nrequire("./e");', 'module', null, 'module', 'import'],
  ['mixed: a bare import beside CommonJS', '/p.js', 'import "./d";\nrequire("./e");', 'module', null, 'module', 'import'],
  ['mixed: top-level await beside CommonJS', '/p.js', 'await f();\nrequire("./e");', 'module', null, 'module', 'import'],
  // nothing to go on at all: a module, which is what a bundler feeds a plugin
  ['no evidence', '/p.js', 'g();', 'module', null, 'module', 'import'],
  ['no id at all', null, 'module.exports = 1;', null, null, 'script', 'require'],
];

// a caller with no program at all degrades the way the census does - a module with the option's
// own spelling - rather than throwing out of the verdict store
for (const [label, program] of [['null', null], ['undefined', undefined], ['a string', 'x']]) {
  const format = resolveModuleFormat({ program, importStyleOption: 'require' });
  checkDeep(
    `format/no program (${ label })`,
    { sourceType: format.sourceType, importStyle: format.importStyle },
    { sourceType: 'module', importStyle: 'require' },
  );
}

for (const [label, id, source, declaredSourceType, importStyleOption, sourceType, importStyle] of FORMAT) {
  runBoth(`format: ${ label }`, source, (adapter, prog, rowLabel) => {
    const program = prog.node ?? prog;
    program.sourceType = declaredSourceType ?? 'module';
    const format = resolveModuleFormat({ id, program, declaredSourceType, importStyleOption });
    checkDeep(rowLabel, {
      sourceType: format.sourceType,
      importStyle: format.importStyle,
    }, { sourceType, importStyle });
  });
}

// A UMD file can choose a CommonJS export at runtime and still execute as a classic script.
for (const [label, source, moduleThis] of [
  ['direct export', 'module.exports = 1;', true],
  ['export property', "Object.defineProperty(exports, 'value', { value: 1 });", true],
  ['optional definer', "const Object = null; Object?.defineProperty(exports, 'value', {});", false],
  ['optional define call', "const Object = {}; Object.defineProperty?.(exports, 'value', {});", false],
  ['conditional export', "if (typeof module !== 'undefined') module.exports = 1;", false],
  ['deferred export', 'function publish() { module.exports = 1; }', false],
  ['short-circuited export', "typeof module === 'object' && (module.exports = 1);", false],
  ['shadowed export', "const module = {}; module.exports = 1; require('./dep');", false],
  ['local loader alone', "require('./dep');", false],
]) runBoth(`module receiver: ${ label }`, source, (adapter, path, name) => {
  const program = path.node;
  const format = resolveModuleFormat({ id: '/dist.js', program });
  check(`${ name }/CommonJS spelling`, format.importStyle, 'require');
  check(`${ name }/module receiver`, programHasModuleThis(program), moduleThis);
});

// A subsequent pass can see a lowered tree under the same Program identity.
runBoth('fresh census replaces earlier module markers', 'export const value = 3;', (adapter, prog, label) => {
  const program = prog.node;
  const { body } = program;
  const first = resolveModuleFormat({ id: '/input.mjs', program });
  check(`${ label }/initial ESM`, first.markers.hasLiveESM, true);
  program.body = body.map(node => node.declaration);
  for (const restored of [false, true]) {
    if (restored) program.body = body;
    const { moduleFormat } = collectFileCensus(program, [moduleFormatReducer()]);
    const format = resolveModuleFormat({ id: '/input.mjs', program, moduleFormat, moduleType: 'javascript/dynamic' });
    check(`${ label }/${ restored }/fresh evidence`, format.markers.hasLiveESM, restored);
    check(`${ label }/${ restored }/spelling`, format.importStyle, restored ? 'import' : 'require');
    check(`${ label }/${ restored }/cached diagnostics`, moduleFormatMarkers(program), format.markers);
  }
});

// --- the realm half: a script no CommonJS wrapper is known to host may run bare ---

// `[label, id, source, declaredSourceType, realm]` - where a top-level `var` may be the global object's own slot
const REALM = [
  ['declared script, bare body', '/p.js', 'g();', 'script', true],
  ['declared script, no id', null, 'g();', 'script', true],
  ['declared script, cjs body', '/p.js', 'module.exports = 1;', 'script', false],
  ['declared script, cjs id', '/p.cjs', 'g();', 'script', false],
  ['cjs body, nothing declared', '/p.js', 'module.exports = 1;', 'module', false],
  ['cjs id, nothing declared', '/p.cjs', 'g();', 'module', false],
  ['bare body, nothing declared', '/p.js', 'g();', 'module', false],
  ['esm body under a declared script', '/p.js', 'export const a = 1;', 'script', false],
];

for (const [label, id, source, declaredSourceType, realm] of REALM) {
  runBoth(`realm: ${ label }`, source, (adapter, prog, rowLabel) => {
    const program = prog.node ?? prog;
    program.sourceType = declaredSourceType;
    resolveModuleFormat({ id, program, declaredSourceType });
    check(rowLabel, programTopLevelIsRealm(program), realm);
  });
}

// --- the verdict is stored on the node, so ask it twice ---

// the two side tables live at module scope and outlive any one plugin instance: a second core-js
// plugin in the same pipeline reaches the SAME Program with an emission option of its own. the
// language half may not move under it, or the first plugin's Annex-B answers change behind it -
// which is the whole reason `importStyle` is absent from that half
runBoth('verdict: a flipped emission option leaves the language half alone', 'module.exports = 1;', (adapter, prog, label) => {
  const program = prog.node ?? prog;
  program.sourceType = 'script';
  function ask(importStyleOption) {
    return resolveModuleFormat({ id: '/p.js', program, declaredSourceType: 'script', importStyleOption });
  }
  const first = ask('import');
  const second = ask('require');
  const third = ask('import');
  checkDeep(
    label,
    [
      second.sourceType,
      third.sourceType,
      // ... while the SPELLING is the caller's own each time, and this row means nothing unless
      // the two callers really did ask for different ones
      [second.importStyle, third.importStyle],
    ],
    [
      first.sourceType,
      first.sourceType,
      ['require', 'import'],
    ],
  );
});

// --- the verdict's own domain, checked for INTERNAL coherence ---

// the three inputs crossed whole - what the host declared, what the id names, what the body spells -
// and each cell asked whether the three answers agree with each other rather than with a table typed
// twice. The table above says what each row SHOULD be; this says no row can be self-contradictory
{
  const IDS = [['none', null], ['.js', '/p.js'], ['.cjs', '/p.cjs'], ['.mjs', '/p.mjs']];
  const DECLARED = [['module', 'module'], ['script', 'script'], ['none', null]];
  const BODIES = [
    ['empty', 'g();', false, false],
    ['esm', 'export const a = 1;', true, false],
    ['cjs', 'module.exports = 1;', false, true],
    ['mixed', 'export const a = 1;\nmodule.exports = 1;', true, true],
  ];
  let cells = 0;
  for (const [idLabel, id] of IDS) {
    for (const [declaredLabel, declaredSourceType] of DECLARED) {
      for (const [bodyLabel, source, esm, cjs] of BODIES) {
        cells++;
        const formats = [];
        for (const adapter of adapters) {
          const parsed = adapter.parseAndScope(source);
          const program = parsed.node ?? parsed;
          program.sourceType = declaredSourceType ?? 'module';
          const format = resolveModuleFormat({ id, program, declaredSourceType });
          formats.push(format);
          const broken = [];
          // live module evidence is PROOF: nothing may read such a body as a script
          if (esm && format.sourceType !== 'module') broken.push('esm body read as a script');
          if (!['module', 'script'].includes(format.sourceType)) broken.push('unknown source type');
          if (format.sourceIsMixed !== (esm && cjs)) broken.push('sourceIsMixed disagrees with the body');
          if (!['import', 'require'].includes(format.importStyle)) broken.push('unknown spelling');
          // nothing consumes ESM here, so a body that keeps its own may not be spelled `require`
          if (format.importStyle === 'require' && esm) broken.push('require in a kept module');
          check(`format-domain/${ adapter.name }/${ idLabel }/${ declaredLabel }/${ bodyLabel }`, broken.join('; '), '');
        }
        checkDeep(`format-domain/parity/${ idLabel }/${ declaredLabel }/${ bodyLabel }`, formats[0], formats[1]);
      }
    }
  }
  check('format-domain/the cross is whole', cells, IDS.length * DECLARED.length * BODIES.length);
}

// --- `require` is not a spelling every program has ---

// our injected call lands at the TOP of the body, so the question is what the name holds THERE.
// `[label, id, source, importStyle, requireDeclined]`
const SPELLABLE = [
  // a hoisted function carries its body from the first line, so the call reaches the user's own
  ['top-level function require', '/p.js', 'function require(x) { return x; }\nmodule.exports = 1;', 'import', true],
  // a lexical binding is in TDZ there
  ['lexical require', '/p.js', 'let require = f;\nmodule.exports = 1;', 'import', true],
  ['class require', '/p.js', 'class require {}\nmodule.exports = 1;', 'import', true],
  // a `var` only REDECLARES: inside the wrapper it starts out holding the loader the host passed
  ['var require in a wrapper', '/p.cjs', 'var require = f;\nmodule.exports = 1;', 'require', false],
  // a block function does not hoist over a wrapper PARAMETER (B.3.3.1), so it shadows nothing there
  ['block function require in a wrapper', '/p.cjs', '{ function require() {} }\nmodule.exports = 1;', 'require', false],
  ['no binding at all', '/p.cjs', 'module.exports = 1;', 'require', false],
];

for (const [label, id, source, importStyle, requireDeclined] of SPELLABLE) {
  runBoth(`spellable: ${ label }`, source, (adapter, prog, rowLabel) => {
    const program = prog.node ?? prog;
    program.sourceType = 'script';
    const format = resolveModuleFormat({ id, program, declaredSourceType: 'script' });
    checkDeep(rowLabel, { importStyle: format.importStyle, requireDeclined: format.requireDeclined }, { importStyle, requireDeclined });
  });
}

// a MODULE asked for the `require` spelling by its caller is the one host left where a program-level
// `var require` swallows the call: no loader parameter stands behind the name there
runBoth('spellable: var require in a module asked to spell it', 'var require = f;\nexport const a = 1;', (adapter, prog, label) => {
  const format = resolveModuleFormat({ id: '/p.js', program: prog.node ?? prog, importStyleOption: 'require' });
  checkDeep(
    label,
    { importStyle: format.importStyle, requireDeclined: format.requireDeclined },
    { importStyle: 'import', requireDeclined: true },
  );
});

// Webpack-family module kinds override filename heuristics without inventing a realm global.
for (const moduleType of ['javascript/auto', 'javascript/dynamic', 'javascript/esm']) {
  for (const source of ['this.value = 1;', 'typeof module;', 'export const value = 1;']) {
    runBoth(`host format/${ moduleType }/${ source }`, source, (adapter, prog, label) => {
      const format = resolveModuleFormat({ id: '/probe.mjs', program: prog.node, moduleType });
      const esm = moduleType === 'javascript/esm' || source.startsWith('export');
      check(`${ label }/goal`, format.sourceType, esm ? 'module' : 'script');
      check(`${ label }/injection`, format.importStyle, esm ? 'import' : 'require');
      check(`${ label }/wrapper`, programTopLevelIsRealm(prog.node), false);
    });
  }
}

// A permissive parse goal cannot change the loader selected by an ESM filename.
for (const ext of ['mjs', 'mts', 'mjs?worker', 'mts#part']) {
  for (const goal of ['script', 'commonjs', 'module']) {
    runBoth(`ESM id/${ ext }/${ goal }`, '[1].at(0);', (adapter, prog, label) => {
      prog.node.sourceType = goal;
      const format = resolveModuleFormat({ id: `/worker.${ ext }`, program: prog.node, declaredSourceType: goal });
      check(`${ label }/language`, format.sourceType, 'module');
      check(`${ label }/injection`, format.importStyle, 'import');
      check(`${ label }/realm`, programTopLevelIsRealm(prog.node), false);
    });
  }
}

for (const goal of ['script', 'commonjs', 'module']) for (const name of ['require', 'dep']) {
  runBoth(`unpublished require/${ goal }/${ name }`, `var ${ name } = require("./dep");`, (adapter, prog, label) => {
    prog.node.sourceType = goal;
    check(`${ label }/unpublished`, hostRequireCallLimit(prog.node), 0);
    resolveModuleFormat({ id: '/input.cjs', program: prog.node, declaredSourceType: goal });
    check(`${ label }/published`, hostRequireCallLimit(prog.node), name === 'require' ? 0 : 1);
  });
}

// A closed reference query may enumerate private bindings but must decline an externally visible one.
for (const [id, goal, source, closed] of [
  ['/input.js', 'script', 'const value = 1; use(value);', false],
  ['/input.js', 'script', '{ const value = 1; use(value); }', true],
  ['/input.cjs', 'commonjs', 'const value = 1; use(value);', true],
  ['/input.mjs', 'module', 'const value = 1; use(value);', true],
  ['/input.mjs', 'module', 'const value = 1; use(value); export { value };', false],
]) {
  runBoth(`closed references/${ id }/${ source }`, source, (parser, prog, label) => {
    resolveModuleFormat({ id, program: prog.node, declaredSourceType: goal });
    const call = parser.pickPath(prog, 'CallExpression');
    const resolver = parser.makeResolver();
    check(`${ label }/closed`, resolver.collectBindingReferences(call, 'value', { closed: true }) !== null, closed);
    check(`${ label }/local read`, resolver.collectBindingReferences(call, 'value')?.some(ref => ref.node === call.node.arguments[0]), true);
  });
}

// CommonJS vars belong to the wrapper, not the realm, regardless of whether the host
// writes the format verdict back onto its Program. A bare Script var remains observable.
for (const goal of ['script', 'module', 'commonjs']) for (const cjs of [false, true]) {
  runBoth(`receiver format/${ goal }/${ cjs }`, 'var list; list = [4]; list.at(0);', (parser, prog, label) => {
    prog.node.sourceType = goal;
    const declaredSourceType = cjs ? 'commonjs' : 'script';
    const format = resolveModuleFormat({ id: '/input.js', program: prog.node, declaredSourceType });
    check(`${ label }/language`, format.sourceType, 'script');
    check(`${ label }/realm`, programTopLevelIsRealm(prog.node), !cjs);
    const path = parser.pickPath(prog, 'MemberExpression', p => p.node.property.name === 'at');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    check(`${ label }/reuse`, isReusableReceiver(path.node.object, {
      interveningEffects: true,
      ctx: { scope: path.scope, adapter, path },
    }), cjs);
  });
}

finish();
