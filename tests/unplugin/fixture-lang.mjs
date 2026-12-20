// fixture-language resolution shared by the unplugin fixture runner and the AST-engine
// roundtrip gate: the babel-shaped options sidecar decides the oxc parse dialect
import { parseSync } from 'oxc-parser';
import { moduleIdLanguage } from '../../packages/core-js-polyfill-provider/helpers/path-normalize.js';

// oxc-parser auto-enables JSX/TS based on file extension. `.ts` covers the typescript
// plugin (default fallback), `.jsx` for JSX-only without TS, `.tsx` when both. matrix
// of the 4 fields: (jsx, ts) -> '.tsx'; (jsx, !ts) -> '.jsx'; (!jsx, ts) -> '.ts';
// (!jsx, !ts) -> '.ts' (default - typescript-friendly is the safe default)
export function inferTestId(babelOptions) {
  if (babelOptions.filename) return babelOptions.filename;
  const parserPlugins = babelOptions.parserOpts?.plugins ?? [];
  const hasJsx = parserPlugins.includes('jsx');
  const hasTs = parserPlugins.includes('typescript');
  if (hasJsx) return hasTs ? 'input.tsx' : 'input.jsx';
  return 'input.ts';
}

// Runtime ESM syntax that is invalid in CommonJS `.cts` unless source-wins fallback is enabled.
const TYPE_SPACE_DECLARATIONS = new Set([
  'TSDeclareFunction',
  'TSInterfaceDeclaration',
  'TSTypeAliasDeclaration',
]);

function isLiveEsmStatement(node) {
  switch (node?.type) {
    case 'ImportDeclaration':
      return node.importKind !== 'type' && node.importKind !== 'typeof';
    case 'ExportAllDeclaration':
      return node.exportKind !== 'type';
    case 'ExportDefaultDeclaration':
      return node.declaration?.declare !== true && !TYPE_SPACE_DECLARATIONS.has(node.declaration?.type);
    case 'ExportNamedDeclaration': {
      if (node.exportKind === 'type') return false;
      const { declaration } = node;
      if (declaration?.type === 'TSImportEqualsDeclaration') return false;
      if (declaration) return declaration.declare !== true && !TYPE_SPACE_DECLARATIONS.has(declaration.type);
      return true;
    }
  }
  return false;
}

// Output may retain CommonJS wrapper syntax such as a top-level return. Keep pinned ESM
// and CommonJS validation strict, and retain the original diagnostic when neither goal accepts it.
export function parseFixture(id, source, { allowModuleFallback = false } = {}) {
  const lang = moduleIdLanguage(id);
  const dialect = lang ? { lang: lang.ts ? lang.jsx ? 'tsx' : 'ts' : 'jsx' } : {};
  if (lang?.script) {
    // eslint-disable-next-line node/no-sync -- fixture validation consumes the AST synchronously
    const commonjs = parseSync(id, source, { ...dialect, sourceType: 'commonjs' });
    const hasParseErrors = commonjs.errors?.some(error => error.severity === 'Error');
    const hasEsmInCts = !hasParseErrors && lang.ts && commonjs.program.body.some(isLiveEsmStatement);
    if (!hasParseErrors && !hasEsmInCts) {
      commonjs.program.sourceType = 'script';
      return commonjs;
    }
    const strictResult = hasEsmInCts
      ? { ...commonjs, errors: [...commonjs.errors ?? [], { severity: 'Error', message: 'ESM syntax is not allowed in CommonJS .cts' }] }
      : commonjs;
    if (!allowModuleFallback) return strictResult;
    // eslint-disable-next-line node/no-sync -- source-wins fixtures carry ESM syntax under a .cjs/.cts id
    const esm = parseSync(id, source, { ...dialect, sourceType: 'module' });
    return esm.errors?.some(error => error.severity === 'Error') ? strictResult : esm;
  }
  // eslint-disable-next-line node/no-sync -- fixture validation consumes the AST synchronously
  const parsed = parseSync(id, source, { ...dialect, sourceType: 'module' });
  if (parsed.errors?.some(error => error.severity === 'Error') && !lang?.esm) {
    // eslint-disable-next-line node/no-sync -- retry the same source in its wrapper
    const commonjs = parseSync(id, source, { ...dialect, sourceType: 'commonjs' });
    if (!commonjs.errors?.some(error => error.severity === 'Error')) {
      commonjs.program.sourceType = 'script';
      return commonjs;
    }
  }
  return parsed;
}

export function parseFixtureOrNull(id, source, options) {
  const parsed = parseFixture(id, source, options);
  return parsed.errors?.some(error => error.severity === 'Error') ? null : parsed;
}

// A `.cjs` fixture whose own input already carries ESM syntax (source-wins) legitimately emits ESM;
// every other `.cjs` fixture stays strictly CommonJS so an injected `import` fails validation.
export function fixtureAllowsModuleFallback(id, source) {
  return Boolean(moduleIdLanguage(id)?.script)
    && parseFixtureOrNull(id, source) === null
    && parseFixtureOrNull(id, source, { allowModuleFallback: true }) !== null;
}

// the @core-js plugin's own options out of the babel-shaped fixture options; `targets`
// falls through from the top level and a babel-loader caller pins the webpack bundler
export function extractPluginOptions(babelOptions) {
  const { plugins } = babelOptions;
  if (plugins) for (const plugin of plugins) {
    if (Array.isArray(plugin) && plugin[0] === '@core-js') {
      const options = { ...plugin[1] };
      if (!options.targets && babelOptions.targets) options.targets = babelOptions.targets;
      if (babelOptions.caller?.name === 'babel-loader') options.bundler = 'webpack';
      return options;
    }
  }
  return null;
}

const SKIP_DIRS = new Set([
  'source-script',
  'cjs-transform-export',
  // babel-only: regression depends on `transform-destructuring` rewriting the param's
  // ObjectPattern to `_ref` Identifier between core-js's pre-traversal and programExit
  // emission. unplugin extracts only `@core-js` from `babelOptions.plugins` and runs it
  // standalone, so the AST shape that triggered the bug never appears here
  'audit-synth-swap-survives-transform-destructuring',
  // babel-only: the row is about a SIBLING babel plugin (`@babel/plugin-transform-modules-commonjs`)
  // rewriting the body after our programExit. unplugin has no babel plugin chain - it parses with
  // oxc and runs core-js standalone - so neither the rewrite nor the diagnostic exists here.
  // SKIP_DIRS matches by basename so the single entry covers both copies of the fixture
  'audit-late-cjs-rewriter-uniform-output',
  // babel-only: depends on `transform-object-rest-spread` inlining `Object.assign` for the spread
  // under setSpreadProperties, which our post-pass then polyfills. unplugin runs core-js standalone
  // (no babel plugin chain), so the spread is never lowered to an Object.assign here
  'audit-object-spread-introduced-assign-polyfills',
]);

// flow language fixtures: oxc-parser doesn't support Flow syntax, so unplugin can't run
// them. detection routes through the explicit `flow` parser plugin in options.json -
// earlier name-based heuristic (`dirName.includes('-flow-')`) over-skipped unrelated
// audit fixtures whose names merely mention `flow` (e.g. `*-control-flow-bail`,
// `*-flow-multi-hop`, `*-flow-segments`), all of which actually parse as TS or vanilla JS
// a declared `sourceType` is a BABEL option and never reaches unplugin, which takes its parse goal
// from the file itself. the two legs are then told different things about the same bytes wherever a
// row declares `script` under an id that does not spell CommonJS: babel reads a sloppy wrapper, oxc
// reads a module, and the outputs part over strictness and the injection spelling. a `.cjs` / `.cts`
// id says the same thing to both, so those rows keep running - as does a row that declares `script`
// and NAMES no id, where the id this module infers decides the host for both legs alike
const NAMED_SOURCE_ID = /\.[cm]?[jt]sx?$/iu;
const COMMONJS_EXTENSION = /\.c[jt]s$/iu;
function declaresScriptUnreadableFromTheId(babelOptions) {
  const id = babelOptions?.filename ?? '';
  return babelOptions?.sourceType === 'script' && NAMED_SOURCE_ID.test(id) && !COMMONJS_EXTENSION.test(id);
}

export function shouldSkip(dirName, babelOptions) {
  if (SKIP_DIRS.has(dirName) || declaresScriptUnreadableFromTheId(babelOptions)) return true;
  const plugins = babelOptions?.parserOpts?.plugins ?? [];
  return plugins.some(p => (typeof p === 'string' ? p : p?.[0]) === 'flow');
}
