// Run the actual helper producers between the injection stages. CommonJS moves pre's bindings
// into a function; Babel's typeof transform may request another helper after Program.exit.
import { deepStrictEqual, doesNotMatch, match } from 'node:assert/strict';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { transformAsync } from '@babel/core';
import unplugin from '@core-js/unplugin';
import commonjs from '@rollup/plugin-commonjs';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import { rollup } from 'rollup';
import { closeRollupBundle } from './warning-policy.mjs';

const require = createRequire(import.meta.url);
const generator = `var tag = Symbol('tag');
function* values() { yield 1; yield 2; }
module.exports = function () {
  var list = [];
  for (var item of values()) list.push(item);
  return [Array.from(values()), list];
};`;
const subclass = `const token = Symbol('key');
const key = {};
key[Symbol.toPrimitive] = function () { return token; };
class Base {}
class Derived extends Base { [key]() { return 42; } }
export const answer = new Derived()[token]();`;

async function build({ source, method, phase, esm = true }) {
  const options = { method, version: '4.0', mode: 'full', targets: { ie: 11 } };
  const directory = import.meta.dirname.replaceAll('\\', '/');
  const id = `${ directory }/helper-input.${ phase || !esm ? 'cjs' : 'mjs' }`;
  const input = `${ directory }/helper-entry.mjs`;
  const entry = phase ? `import read from ${ JSON.stringify(id) }; export const answer = read();`
    : `export { answer } from ${ JSON.stringify(id) };`;
  const plugins = phase ? ['transform-for-of', 'transform-regenerator'] : ['transform-classes', 'transform-typeof-symbol'];
  if (!esm) plugins.push('transform-modules-commonjs');
  let transformed;
  const bundle = await rollup({
    input,
    plugins: [
      {
        name: 'compiled-helper-input',
        resolveId(name) { if (name === id || name === input) return name; },
        load(name) { if (name === id) return source; if (name === input) return entry; },
        async transform(code, filename) {
          if (filename !== id) return null;
          return (await transformAsync(code, {
            filename,
            sourceType: 'unambiguous',
            babelrc: false,
            configFile: false,
            plugins: [
              ...phase ? [] : [[require.resolve('@core-js/babel-plugin'), options]],
              ...plugins.map(name => require.resolve(`@babel/plugin-${ name }`)),
            ],
          })).code;
        },
      },
      ...phase ? [unplugin.rollup({ ...options, phase })] : [],
      nodeResolve(),
      commonjs({ strictRequires: true }),
      {
        name: 'observe-helper-output',
        transform: { order: 'post', handler(code, filename) { if (filename === id) transformed = code; } },
      },
    ],
  });
  try {
    const [chunk] = (await bundle.generate({ format: 'iife', name: 'compiledHelpers' })).output;
    deepStrictEqual(chunk.imports, []);
    const answer = runInNewContext(`delete globalThis.Symbol; delete globalThis.Reflect; delete Array.from;\n${ chunk.code }\nJSON.stringify(compiledHelpers.answer);`);
    return { answer: JSON.parse(answer), transformed };
  } finally {
    await closeRollupBundle(bundle);
  }
}

export async function compiledHelpers(run) {
  for (const phase of ['post', 'pre+post']) await run(`Rollup/CommonJS generator/${ phase }`, async () => {
    const { answer, transformed } = await build({ source: generator, method: 'usage-pure', phase });
    deepStrictEqual(answer, [[1, 2], [1, 2]]);
    for (const entry of ['get-iterator', 'symbol/iterator', 'symbol/to-string-tag', 'symbol/constructor']) {
      match(transformed, new RegExp(`@core-js/pure/full/${ entry }["']`, 'u'));
    }
    doesNotMatch(transformed, /@core-js\/pure\/full\/symbol["']/u);
  });
  for (const esm of [true, false]) await run(`Babel subclass/usage-pure/${ esm ? 'ESM' : 'CommonJS' }`, async () => {
    const { answer } = await build({ source: subclass, method: 'usage-pure', esm });
    deepStrictEqual(answer, 42);
  });
  await run('Babel subclass/usage-global', async () => {
    const source = 'class Base {} class Derived extends Base {} export const answer = new Derived() instanceof Base;';
    const { answer, transformed } = await build({ source, method: 'usage-global' });
    deepStrictEqual(answer, true);
    match(transformed, /core-js\/modules\/es\.symbol\.iterator["']/u);
    doesNotMatch(transformed, /core-js\/modules\/es\.reflect\.namespace["']/u);
  });
}
