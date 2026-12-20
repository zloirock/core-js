// Declaring capture refs can brace a loop before its assignment is replaced. The
// finished body needs one block; blocks explicitly written by the author stay intact.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import babelPlugin from '../../packages/core-js-babel-plugin/index.js';
import { createChecker } from '../polyfill-provider/harness.mjs';

const { BABEL_REQUIRE_FROM } = process.env;
const requireBabel = BABEL_REQUIRE_FROM
  ? createRequire(pathToFileURL(`${ path.resolve(BABEL_REQUIRE_FROM) }/`).href)
  : createRequire(import.meta.url);
const { parseAsync, transformAsync, transformFromAstAsync } = requireBabel('@babel/core');
const { check, finish } = createChecker('bodyless-array-capture');

const hosts = [
  ['for-of', 'for (const item of rows)', ''],
  ['for-in', 'for (const key in rows)', ''],
  ['for', 'for (let index = 0; index < count; index++)', ''],
  ['while', 'while (condition)', ''],
  ['do-while', 'do', 'while (condition);'],
  ['if', 'if (condition)', ''],
  ['labeled loop', 'outer: for (const item of rows)', ''],
];

function blockDepth(node) {
  if (node?.type !== 'BlockStatement') return 0;
  let inner = 0;
  for (const statement of node.body) inner = Math.max(inner, blockDepth(statement));
  return 1 + inner;
}

for (const method of ['usage-pure', 'usage-global']) {
  for (const [name, prefix, suffix] of hosts) for (const braced of [false, true]) {
    const assignment = '[{ flat: selected }] = [source];';
    const body = braced ? `{ { ${ assignment } } }` : assignment;
    const { ast, code } = await transformAsync(`let selected; ${ prefix } ${ body } ${ suffix }`, {
      ast: true,
      configFile: false,
      babelrc: false,
      filename: 'input.mjs',
      plugins: [[babelPlugin, { method, version: '4.0', targets: { ie: 11 } }]],
    });
    let control = ast.program.body.at(-1);
    if (control.type === 'LabeledStatement') control = control.body;
    const block = control.type === 'IfStatement' ? control.consequent : control.body;
    const label = `${ method }: ${ name }: source blocks ${ braced ? 2 : 0 }`;
    const entry = method === 'usage-pure' ? '@core-js/pure/actual/array/instance/flat' : 'core-js/modules/es.array.flat';
    check(`${ label }: polyfill stays live`, code.includes(entry), true);
    check(
      `${ label }: body shape`,
      block.type,
      braced || method === 'usage-pure' ? 'BlockStatement' : 'ExpressionStatement',
    );
    check(`${ label }: exact block nesting`, blockDepth(block), braced ? 2 : method === 'usage-pure' ? 1 : 0);
  }
}

// Direct FunctionDeclaration in strict bodies, nested varless field memos, TS parameter
// property refs, bodyless guarded alias destructuring, and lifted realm-selection effects.
const pureOptions = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
for (const [label, source] of [
  ['fn decl', 'export const r = (function({ from, ...rest } = Array) { function from() { return 17; } return from([1]); })();'],
  ['arrow fn decl', 'export const r = (({ from, ...rest } = Array) => { function from() { return 1; } return from(); })();'],
  ['async fn decl', 'export const r = (function({ from, ...rest } = Array) { async function from() { return 1; } return from; })();'],
]) {
  const { code } = await transformAsync(source, { filename: 'input.mjs', configFile: false, babelrc: false, plugins: [[babelPlugin, pureOptions]] });
  // Early duplicate lexical/function binding checks run during parse in strict module mode.
  check(`strict direct function/${ label }/parses`, !!await parseAsync(code, { filename: 'input.mjs', sourceType: 'module', configFile: false, babelrc: false }), true);
}
{
  const source = 'let a, from, isArray, rest; class K { x = ({ inner: { a, from, isArray, ...rest } } = { inner: Array }); } new K();';
  const { code } = await transformAsync(source, { filename: 'input.mjs', configFile: false, babelrc: false, plugins: [[babelPlugin, pureOptions]] });
  const result = runInNewContext(`"use strict";\n${ code.replaceAll(/^import .*$/gm, 'const _Array$from = Array.from;') }\nJSON.stringify([typeof from, typeof isArray])`);
  check('field initializer shares outer varless memo slot', result, '["function","function"]');
  const classNameSrc = 'class Registry { Handler = class { static key = ["a", "b"].at(-1); }; }';
  const classNameOut = await transformAsync(classNameSrc, { filename: 'input.mjs', configFile: false, babelrc: false, plugins: [[babelPlugin, pureOptions]] });
  const classNameRt = runInNewContext(`"use strict";\n${ classNameOut.code.replaceAll(/^import _atMaybeArray .*$/gm, 'const _atMaybeArray = a => i => a[i < 0 ? a.length + i : i];') }\nconst reg = new Registry(); JSON.stringify([reg.Handler.name, reg.Handler.key])`);
  check('varless memo keeps inferred anonymous class name', classNameRt, '["Handler","b"]');
}
{
  const source = 'const M = cond ? Array : custom;\nclass C { constructor(public x = ({ from = fb } = M)) {} }';
  const { code } = await transformAsync(source, {
    filename: 'input.ts',
    configFile: false,
    babelrc: false,
    parserOpts: { plugins: ['typescript'] },
    plugins: [[babelPlugin, pureOptions]],
  });
  check('TS parameter property memo localizes to IIFE', /\(\(\) => \{.*var _ref;/su.test(code), true);
  const splitSource = 'const M = cond ? Array : custom;\nlet from, ofFn;\nclass D { constructor(public x = ({ from = fb, of: ofFn = fb } = M)) {} }';
  const splitOut = await transformAsync(splitSource, {
    filename: 'input.ts',
    configFile: false,
    babelrc: false,
    parserOpts: { plugins: ['typescript'] },
    plugins: [[babelPlugin, pureOptions]],
  });
  check('TS parameter property split memo localizes to IIFE', /\(\(\) => \{.*var _ref, _ref2;/su.test(splitOut.code), true);
  const nestedSource = 'const M = flag ? Array : custom;\nconst box = { C: M };\nlet from;\nclass E { constructor(public x = ({ C: { from } } = box)) {} }';
  const nestedOut = await transformAsync(nestedSource, {
    filename: 'input.ts',
    configFile: false,
    babelrc: false,
    parserOpts: { plugins: ['typescript'] },
    plugins: [[babelPlugin, pureOptions]],
  });
  check('TS parameter property nested keyed capture localizes to IIFE', /\(\(\) => \{.*var _ref, _ref2;/su.test(nestedOut.code), true);
  check('TS parameter property nested keyed capture leaves no outer _ref2', /^var _ref/m.test(nestedOut.code), false);
  const nestedBody = nestedOut.code
    .replace(/^import _Array\$from .*$/m, 'const _Array$from = () => "poly-from";')
    .replace('public x =', 'x =');
  const nestedResult = runInNewContext(
    `"use strict"; const flag = true, custom = {}; ${ nestedBody } new E(); from();`,
  );
  check('TS parameter property nested keyed capture runtime', nestedResult, 'poly-from');
}
{
  const source = 'const M = cond ? Array : custom;\nlet from, of, foo;\nif (flag) ({ from, foo } = M);\nif (flag) ({ from, of, foo } = M);';
  const { code } = await transformAsync(source, { filename: 'input.mjs', configFile: false, babelrc: false, plugins: [[babelPlugin, pureOptions]] });
  check('bodyless if guarded alias injects from', code.includes('@core-js/pure/actual/array/from'), true);
  check('bodyless if guarded alias injects of', code.includes('@core-js/pure/actual/array/of'), true);
  const body = code
    .replace(/^import _Array\$from .*$/m, 'const _Array$from = () => "poly-from";')
    .replace(/^import _Array\$of .*$/m, 'const _Array$of = () => "poly-of";');
  const result = runInNewContext(`"use strict"; const cond = true, flag = true, custom = {}; ${ body } JSON.stringify([from(), of()])`);
  check('bodyless if guarded alias runtime', result, '["poly-from","poly-of"]');
}
{
  const source = 'let P, k = 0; const box = [];\n'
    + 'if (cond) ({ Promise: P } = (k = globalThis) || self);\n'
    + 'for (let i = 0; i < 2; i++) ({ Promise: P } = (box[i] = globalThis) || self);';
  const { code } = await transformAsync(source, { filename: 'input.mjs', configFile: false, babelrc: false, plugins: [[babelPlugin, pureOptions]] });
  const body = code
    .replace(/^import _globalThis .*$/m, 'const _globalThis = { tag: "g" };')
    .replace(/^import _Promise .*$/m, 'const _Promise = function P() {};');
  const result = runInNewContext(`"use strict"; const cond = false; ${ body } JSON.stringify({ k, len: box.length })`);
  check('bodyless lifted realm selection stays inside control slot', result, '{"k":0,"len":2}');
}
{
  const src = '(function ({ from, ...rest } = Array) { function from() { return 17; } return from(); })();';
  const ast = await parseAsync(src, { filename: 'input.mjs', sourceType: 'module', configFile: false, babelrc: false });
  function renamer() {
    return {
      visitor: {
        FunctionExpression(path) {
          if (path.scope.hasBinding('from')) path.scope.rename('from', 'read');
        },
      },
    };
  }
  await transformFromAstAsync(ast, src, {
    filename: 'input.mjs',
    configFile: false,
    babelrc: false,
    cloneInputAst: false,
    plugins: [[babelPlugin, pureOptions], renamer],
  });
  const second = await transformFromAstAsync(ast, src, {
    filename: 'input.mjs',
    configFile: false,
    babelrc: false,
    cloneInputAst: false,
    plugins: [[babelPlugin, pureOptions]],
  });
  check('direct function cache resets across cloneInputAst:false rename', runInNewContext(second.code.replaceAll(/^import .*$/gm, '')), 17);
}

finish();
