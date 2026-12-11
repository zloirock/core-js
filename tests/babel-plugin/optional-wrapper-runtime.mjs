/* eslint-disable max-depth -- Independent dialect, phase and realm axes. */
// Source parentheses seal optional chains; erased type wrappers do not.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import babelPlugin from '../../packages/core-js-babel-plugin/index.js';
import createUnplugin from '../../packages/core-js-unplugin/internals/plugin.js';
import { runInWorker } from '../transpiler-differential/realm-runner.mjs';
import { STRIP_GLOBALS } from '../transpiler-differential/strip-manifest.mjs';
import { createChecker, scenarioSource } from '../polyfill-provider/harness.mjs';
import { importSet } from '../transpiler-differential/harness.mjs';

const requireBabel = process.env.BABEL_REQUIRE_FROM
  ? createRequire(pathToFileURL(`${ path.resolve(process.env.BABEL_REQUIRE_FROM) }/`).href)
  : createRequire(import.meta.url);
const { transformAsync } = requireBabel('@babel/core');
const tsStrip = requireBabel('@babel/plugin-transform-typescript').default;
const { check, finish } = createChecker('optional-wrapper-runtime', {
  tsc: 'Dynamic realm fixtures exercise erased wrappers, not annotated type inference.',
});
const cases = [
  ['stored-non-null', 'let held; return (held = globalThis.window)?.self!.box;'],
  ['stored-plain', 'let held; return (held = globalThis.window)?.self.box;'],
  ['stored-sealed', 'let held; return ((held = globalThis.window)?.self)!.box;'],
  ['stored-cast-sealed', 'let held; return ((held = globalThis.window)?.self as any).box;'],
  ['stored-key-effects', 'let held; return (effects.push("prefix"), held = globalThis.window)?.self![(effects.push("key"), "box")];'],
  ['alias-live-window', 'const g = globalThis; return g?.window?.self.box;'],
  ['alias-alias-live-window', 'const first = globalThis; const g = first; return g?.window?.self.box;'],
  ['alias-selection-live-window', 'const g = typeof self === "object" ? self : globalThis; return g?.window?.self.box;'],
  ['alias-plain-window', 'const g = globalThis; return g.window?.self.box;'],
  ['alias-second-optional', 'const g = globalThis; return g?.window?.self?.box;'],
  ['narrow-non-null-call', 'const w: any = typeof window !== "undefined" ? window : undefined; return w?.Array.of((effects.push("arg"), 3))!.length;'],
  ['narrow-non-null-member', 'let w: any = globalThis; if (choice) w = null; return w?.Map!.groupBy([1], (x: number) => x).size;'],
  ['narrow-sealed-call', 'const w: any = typeof window !== "undefined" ? window : undefined; return (w?.Array.of((effects.push("arg"), 3)))!.length;'],
  ['narrow-paren-base', 'let w: any = globalThis; if (choice) w = null; return (w)?.Array.of((effects.push("arg"), 3))[0];'],
  ['narrow-double-paren-base', 'let w: any = globalThis; if (choice) w = null; return ((w))?.Array.from((effects.push("arg"), [3]))[0];'],
  ['tagged-prototype', 'return (globalThis.window?.Promise[(effects.push("key"), "prototype")].isPrototypeOf)`tag`;', [...STRIP_GLOBALS, 'Promise']],
  ['narrow-rebuilt-call', 'const w: any = typeof window !== "undefined" ? window : undefined; const values = []; '
    + 'values.push(w?.Array.of((effects.push("arg"), 3))!.length); return values[0];'],
  [
    'narrow-sealed-ts-instantiation',
    'const C: any = choice ? Array : null; '
    + 'const box = { v: 7, m<T>(x: number) { return this.v + x; } }; '
    + 'return (C?.from?.([box])[0].m<number>)((effects.push("arg"), 1));',
  ],
  ['unbound-optional-call', 'let f: any; return f?.()?.self.box;'],
];
const tmp = path.join(import.meta.dirname, '../transpiler-differential/tmp');
await fs.ensureDir(tmp);
const directory = await fs.mkdtemp(path.join(tmp, 'optional-wrappers-'));
let serial = 0;
try {
  // Load the printed TypeScript in Node to check the generator's placement of both `!` and the type arguments.
  const receiver = { f(value) { return this === receiver && value === 1; } };
  for (const [expression, optional, nullResult] of [
    ['(o?.f)!?.<number>(++calls)', true],
    ['(o?.f!)?.<number>(++calls)', true],
    ['((o?.f)<number>)?.(++calls)', true],
    ['((o.f!)<number>)?.(++calls)', true, 'TypeError'],
    ['o?.f?.<number>(++calls)', true],
    ['o.f!?.<number>(++calls)', true, 'TypeError'],
    ['o?.f!<number>(++calls)', false],
  ]) {
    const source = `
      export let calls = 0;
      export function read(o: { f?<T>(value: T): boolean }) {
        try { return ${ expression }; } catch (error: any) { return error.name; }
      }
    `;
    for (const createParenthesizedExpressions of [false, true]) {
      const { code } = await transformAsync(source, {
        configFile: false,
        babelrc: false,
        filename: 'optional-call.ts',
        parserOpts: { plugins: ['typescript'], createParenthesizedExpressions },
        plugins: [[babelPlugin, { method: 'entry-global', targets: { ie: 11 } }]],
      });
      const file = path.join(directory, `call-${ serial++ }.mts`);
      await fs.writeFile(file, code);
      const result = await import(pathToFileURL(file).href);
      const label = `${ expression }/explicit parens=${ createParenthesizedExpressions }`;
      check(`${ label }/null receiver`, result.read(null), nullResult);
      check(`${ label }/live receiver`, result.read(receiver), true);
      check(`${ label }/missing method`, result.read({}), optional ? undefined : 'TypeError');
      check(`${ label }/argument evaluations`, result.calls, optional ? 1 : 2);
    }
  }

  for (const [name, body, stripGlobals = STRIP_GLOBALS] of cases) {
    const source = scenarioSource(`export const effects = []; export function read(choice) { ${ body } }`);
    for (const method of ['usage-global', 'usage-pure']) {
      const options = { method, version: '4.0', targets: { ie: 11 } };
      const outputs = [['native', source]];
      for (const host of ['babel', 'babel-parens', 'unplugin', 'pre+post']) {
        let code = source;
        if (host.startsWith('babel')) code = (await transformAsync(source, {
          filename: 'input.ts',
          configFile: false,
          babelrc: false,
          plugins: [[babelPlugin, options]],
          parserOpts: { plugins: ['typescript'], createParenthesizedExpressions: host === 'babel-parens' },
        })).code;
        else {
          const plugin = createUnplugin(options);
          for (const phase of host === 'pre+post' ? ['pre', 'post'] : ['single']) code = plugin.transform(code, 'input.ts', phase)?.code ?? code;
        }
        outputs.push([host, code]);
      }
      const imports = JSON.stringify([...importSet(outputs[1][1])].sort());
      for (const [host, code] of outputs.slice(2)) check(
        `${ name }/${ method }/${ host }/imports`,
        JSON.stringify([...importSet(code)].sort()),
        imports,
      );
      for (const present of [false, true]) {
        let expected;
        for (const [host, output] of outputs) {
          const module = path.join(directory, `module-${ serial++ }.mjs`);
          const { code } = await transformAsync(output, {
            filename: 'input.ts',
            configFile: false,
            babelrc: false,
            plugins: [tsStrip],
          });
          await fs.writeFile(module, code);
          for (const strip of host === 'native' ? [false] : [false, true]) {
            const file = path.join(directory, `case-${ serial++ }.mjs`);
            await fs.writeFile(file, `const root = Function('return this')();
              root.self = root; root.box = 23;
              ${ present ? 'root.window = root;' : 'delete root.window;' }
              const mod = await import(${ JSON.stringify(pathToFileURL(module).href) });
              export const r = [false, true].map(choice => {
                try { return mod.read(choice); } catch (error) { return error.name; }
              });
              export const effects = mod.effects;`);
            const actual = await runInWorker(file, { strip, stripGlobals });
            if (host === 'native') {
              check(`${ name }/${ present }/native runs`, actual.startsWith('OK|'), true);
              expected = actual;
            } else check(`${ name }/${ method }/${ host }/${ present }/${ strip ? 'stripped' : 'full' }`, actual, expected);
          }
        }
      }
    }
  }

  // Sealed prototype tags rendered by `renderSealedMethodBind` keep raw tag reads in usage-pure.
  const sealedTagCases = [
    [
      'sealed-tag-at',
      'export function run(flag: boolean, xs: any) { const C = flag ? Array : { from: (x: any) => x }; return (C?.from?.(xs).at)`0`; }',
      imports => imports.every(id => !id.includes('/at')),
      '(() => { const ok = mod.run(false, { at(s) { return this.tag + ":" + s[0]; }, tag: "ok" }); '
        + 'let err; try { mod.run(false, [42]); } catch (e) { err = e.name; } return [ok, err]; })()',
      'OK|["ok:0","TypeError"]|[]',
    ],
    [
      'disabled-sealed-tag-line',
      'export function run(flag: boolean, xs: any) { const C = flag ? Array : { from: (x: any) => x };\n'
        + 'return (C?.from?.(xs)\n.at // core-js-disable-line\n)`0`; }',
      imports => imports.every(id => !id.includes('/at')),
      '(() => { const ok = mod.run(false, { at(s) { return this.tag + ":" + s[0]; }, tag: "line" }); '
        + 'let err; try { mod.run(false, [42]); } catch (e) { err = e.name; } return [ok, err]; })()',
      'OK|["line:0","TypeError"]|[]',
    ],
    [
      'disabled-sealed-tag-next-line',
      'export function run(flag: boolean, xs: any) { const C = flag ? Array : { from: (x: any) => x };\n'
        + 'return (C?.from?.(xs)\n// core-js-disable-next-line\n.at\n)`0`; }',
      imports => imports.every(id => !id.includes('/at')),
      '(() => { const ok = mod.run(false, { at(s) { return this.tag + ":" + s[0]; }, tag: "next" }); '
        + 'let err; try { mod.run(false, [42]); } catch (e) { err = e.name; } return [ok, err]; })()',
      'OK|["next:0","TypeError"]|[]',
    ],
    [
      'sealed-tag-ts-as',
      'export function run(flag: boolean, xs: any) { const C = flag ? Array : { from: (x: any) => x }; return ((C?.from?.(xs).at) as any)`0`; }',
      imports => imports.every(id => !id.includes('/at')),
      '(() => { let err; try { mod.run(false, [42]); } catch (e) { err = e.name; } return err; })()',
      'OK|"TypeError"|[]',
    ],
    [
      'sealed-tag-symbol-iterator',
      'export function run(flag: boolean, xs: any) { const C = flag ? Array : { from: (x: any) => x }; return (C?.from?.(xs)[Symbol.iterator])`0`; }',
      imports => imports.every(id => !id.includes('get-iterator-method')) && imports.some(id => id.includes('symbol/iterator')),
      'mod.run(false, { [Symbol.iterator](s) { return this.tag + ":" + s[0]; }, tag: "sym" })',
      'OK|"sym:0"|[]',
    ],
    [
      'sealed-tag-instance-inner-at',
      'export function run(xs: any) { return (xs?.at(0).at)`0`; }',
      imports => imports.some(id => id.includes('/at')),
      'mod.run([{ at(s) { return this.tag + ":" + s[0]; }, tag: "inner" }])',
      'OK|"inner:0"|[]',
    ],
  ];
  for (const [name, source, checkImports, invoke, expected] of sealedTagCases) {
    const options = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
    for (const host of ['babel', 'babel-parens', 'unplugin', 'pre+post']) {
      async function runPass(input) {
        if (host.startsWith('babel')) return (await transformAsync(input, {
          filename: 'sealed-tag.ts',
          configFile: false,
          babelrc: false,
          plugins: [[babelPlugin, options]],
          parserOpts: { plugins: ['typescript'], createParenthesizedExpressions: host === 'babel-parens' },
        })).code;
        const plugin = createUnplugin(options);
        let code = input;
        for (const phase of host === 'pre+post' ? ['pre', 'post'] : ['single']) code = plugin.transform(code, 'sealed-tag.ts', phase)?.code ?? code;
        return code;
      }
      const pass1 = await runPass(source);
      const pass2 = await runPass(pass1);
      check(`${ name }/${ host }/pass2`, pass2, pass1);
      check(`${ name }/${ host }/imports`, checkImports([...importSet(pass1)]), true);
      const module = path.join(directory, `sealed-${ serial++ }.mjs`);
      const { code } = await transformAsync(pass1, {
        filename: 'sealed-tag.ts',
        configFile: false,
        babelrc: false,
        plugins: [tsStrip],
      });
      await fs.writeFile(module, code);
      const file = path.join(directory, `sealed-case-${ serial++ }.mjs`);
      await fs.writeFile(file, `const mod = await import(${ JSON.stringify(pathToFileURL(module).href) });
        export const r = ${ invoke }; export const effects = [];`);
      check(`${ name }/${ host }/stripped`, await runInWorker(file, { strip: true, stripGlobals: STRIP_GLOBALS }), expected);
    }
  }
} finally {
  await fs.remove(directory);
}
finish();
