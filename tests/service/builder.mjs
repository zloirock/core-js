import { doesNotThrow, notStrictEqual, ok, strictEqual } from 'node:assert/strict';
import { createContext, runInContext } from 'node:vm';
import { ModernSyntax } from '../../packages/core-js-builder/config.js';
import external from '@core-js/compat/external' with { type: 'json' };
import builder from '@core-js/builder';
import { parse } from 'acorn';
import createBuilder from '../../packages/core-js-service/internals/infrastructure/builder.js';

const build = createBuilder({ minify: true });
const modules = ['es.array.at', 'es.object.group-by'];

function loadBundle(script) {
  const context = createContext();
  runInContext('delete Array.prototype.at; delete Object.groupBy;', context);
  runInContext(script, context);
  return context;
}

// Every target in the bucket governs both module selection and the emitted syntax.
for (const targets of [{ ie: '11' }, { chrome: '120', ie: '11' }]) {
  const script = await build({ modules, targets });
  const bucket = JSON.stringify(targets);
  doesNotThrow(() => parse(script, { ecmaVersion: 5 }), `builder-2 #1: ${ bucket }`);
  const context = loadBundle(script);

  strictEqual(runInContext('[1, 2, 3].at?.(-1)', context), 3, `builder-1 #1: ${ bucket }`);
  strictEqual(runInContext('Object.groupBy?.([2], String)[2][0]', context), 2, `builder-1 #2: ${ bucket }`);
}

const electron = await build({ modules, targets: { electron: '22', chrome: '140' } });
strictEqual(runInContext('Object.groupBy?.([2], String)[2][0]', loadBundle(electron)), 2, 'builder-1: Electron 22 still needs Object.groupBy');

// The full range ignores the browsers of the project.
const previous = process.env.BROWSERSLIST;
process.env.BROWSERSLIST = 'chrome 130';
try {
  const [minified, readable] = await Promise.all([true, false].map(async minify => {
    const script = await createBuilder({ minify })({ modules, targets: null });
    const expected = await builder({ modules, ignoreBrowserslistConfig: true, minify });
    strictEqual(script, expected.script, `builder-1 #5: minify ${ minify }`);
    doesNotThrow(() => parse(script, { ecmaVersion: 5 }), `builder-2 #2: full range, minify ${ minify }`);
    strictEqual(runInContext('[1, 2, 3].at?.(-1)', loadBundle(script)), 3, `builder-1 #4: full range, minify ${ minify }`);
    return script;
  }));
  notStrictEqual(minified, readable, 'builder-1: the fixture distinguishes both minification modes');
} finally {
  if (previous === undefined) delete process.env.BROWSERSLIST;
  else process.env.BROWSERSLIST = previous;
}

const modern = await build({ modules, targets: { chrome: '120' } });
const empty = await build({ modules: [], targets: { ie: '11' } });

strictEqual(typeof empty, 'string', 'buckets-2 #8: an empty bucket has a script');
doesNotThrow(() => parse(empty, { ecmaVersion: 5 }), 'builder-2: an empty scope produces valid ES5');
for (const [bucket, script] of [['Chrome 120', modern], ['empty scope', empty]]) {
  const context = loadBundle(script);
  ok(runInContext('Array.prototype.at === undefined && Object.groupBy === undefined', context), `builder-1 #3: ${ bucket }`);
}

// ES2015 parsing alone would also allow classes, block bindings and other untested syntax.
const unsupported = new Set([
  'ArrayPattern',
  'AssignmentPattern',
  'ClassDeclaration',
  'ClassExpression',
  'ForOfStatement',
  'MetaProperty',
  'ObjectPattern',
  'RestElement',
  'SpreadElement',
  'Super',
  'TemplateLiteral',
  'YieldExpression',
]);

function checkSyntax(node) {
  if (!node || typeof node != 'object') return;
  const { type } = node;
  ok(!unsupported.has(type), `builder-2: unsupported ${ type }`);
  switch (type) {
    case 'VariableDeclaration':
      strictEqual(node.kind, 'var', 'builder-2: block bindings');
      break;
    case 'ArrowFunctionExpression':
      ok(ModernSyntax.includes('arrow-functions'), 'builder-2: arrow functions');
      break;
    case 'Property':
      ok(!node.method, 'builder-2: concise methods');
      ok(!node.computed, 'builder-2: computed properties');
      if (node.shorthand) ok(ModernSyntax.includes('shorthand-properties'), 'builder-2: shorthand properties');

      break;
    case 'Literal':
      ok(!/^0[bo]/i.test(node.raw), 'builder-2: binary or octal literals');
      ok(!/[uy]/.test(node.regex?.flags ?? ''), 'builder-2: regular expression flags');

      break;
  // No default
  }
  ok(!node.generator, 'builder-2: generator functions');
  for (const value of Object.values(node)) checkSyntax(value);
}

// The matcher may reuse a modern bundle across engines that support these features.
for (const feature of ModernSyntax) ok(Object.hasOwn(external, feature), `builder-2: missing syntax data for ${ feature }`);
for (const minify of [true, false]) {
  const script = await createBuilder({ minify })({ modules: ['es.promise.try'], targets: { chrome: '120' } });
  checkSyntax(parse(script, { ecmaVersion: 2015 }));
  const context = createContext();
  runInContext('delete Promise.try', context);
  runInContext(script, context);
  strictEqual(runInContext('typeof Promise.try', context), 'function', 'builder-2: the modern bundle includes a polyfill');
}
