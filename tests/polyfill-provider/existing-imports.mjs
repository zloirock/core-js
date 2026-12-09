// Cross-parser tests for `scanExistingCoreJSImports`, the pre-pass that recognises core-js imports
// the source already carries. Everything it misses is injected a second time, so the interesting
// cases are the SPELLINGS: a bare specifier, the same one with its `.js`, and the resolved file path
// the injector itself emits under `absoluteImports` - a re-scan blind to that last one duplicates
// every import it wrote.
import { pathToFileURL } from 'node:url';
import { scanEntryLoads, scanExistingCoreJSImports } from '../../packages/core-js-polyfill-provider/detect-usage/entries.js';
import { resolveImportPath } from '../../packages/core-js-polyfill-provider/helpers/path-normalize.js';
import { createChecker } from './harness.mjs';

const { check, finish, runBoth } = createChecker('existing-imports');
function toFileUrl(resolved) {
  return resolved.startsWith('file://') ? resolved : pathToFileURL(resolved).href;
}

// the scanner asks its adapter one thing on this path - the literal behind a specifier - and the
// two dialects spell that literal differently, so the stub answers for BOTH: the parse under test
// is still the real one from each parser
const literalAdapter = {
  packages: ['core-js'],
  getStringValue: node => (node?.type === 'StringLiteral' || node?.type === 'Literal')
    && typeof node.value === 'string' ? node.value : null,
  isStringLiteral: node => (node?.type === 'StringLiteral' || node?.type === 'Literal')
    && typeof node.value === 'string',
  hasBinding: () => false,
  getBindingIdentifier: () => null,
};

function scanGlobals(adapter, programPath) {
  const found = [];
  scanExistingCoreJSImports(programPath.node, {
    packages: ['core-js'],
    pkg: 'core-js',
    mode: 'actual',
    adapter: literalAdapter,
    onGlobalImport: entry => found.push(entry),
  });
  return found;
}

for (const load of ['ES import', 'shadowed require']) {
  const source = 'core-js/modules/es.array.at';
  const statement = load === 'ES import' ? `import '${ source }';` : `require('${ source }');`;
  runBoth(`loader scope/${ load }`, `${ statement } { var require; } export {};`, (adapter, prog, label) => {
    const [, block] = prog.node.body;
    const { body } = block;
    let reads = 0;
    Object.defineProperty(block, 'body', { configurable: true, get() {
      reads++;
      return body;
    } });
    const expected = load === 'ES import' ? 'es.array.at' : '';
    const entries = [];
    scanEntryLoads(prog.node, { adapter: literalAdapter, getCoreJSEntry: () => 'es.array.at' }, ({ entry }) => entries.push(entry));
    check(`${ label }/entry scan`, entries.join(','), expected);
    check(`${ label }/existing imports`, scanGlobals(adapter, prog).join(','), expected);
    if (load === 'ES import') check(`${ label }/no walk for require declarations`, reads, 0);
  });
}

runBoth('bare module specifier', 'import "core-js/modules/es.array.at";', (adapter, prog, lbl) => {
  check(lbl, scanGlobals(adapter, prog).join(','), 'es.array.at');
});

runBoth('module specifier with its extension', 'import "core-js/modules/es.array.at.js";', (adapter, prog, lbl) => {
  check(lbl, scanGlobals(adapter, prog).join(','), 'es.array.at');
});

// the shape `absoluteImports` emits: the package is a path SEGMENT, not the start of the specifier
runBoth('resolved absolute path', 'import "/home/u/app/node_modules/core-js/modules/es.array.at.js";', (adapter, prog, lbl) => {
  check(lbl, scanGlobals(adapter, prog).join(','), 'es.array.at');
});

runBoth(
  'resolved absolute path, require style',
  'require("/home/u/app/node_modules/core-js/modules/es.array.at.js");',
  (adapter, prog, lbl) => {
    check(lbl, scanGlobals(adapter, prog).join(','), 'es.array.at');
  },
);

// a WINDOWS path with backslashes normalizes to forward slashes before the match
runBoth('resolved windows path', String.raw`import "C:\\app\\node_modules\\core-js\\modules\\es.array.at.js";`, (adapter, prog, lbl) => {
  check(lbl, scanGlobals(adapter, prog).join(','), 'es.array.at');
});

// NEGATIVE: a path segment that only LOOKS like the package keeps its own sub-path rules - the
// entry still has to sit under `modules/`
runBoth('absolute path outside modules', 'import "/home/u/app/node_modules/core-js/internals/an-object.js";', (adapter, prog, lbl) => {
  check(lbl, scanGlobals(adapter, prog).join(','), '');
});

// NEGATIVE: another package that merely ends with the same segment name
runBoth('foreign package with a core-js-shaped tail', 'import "/home/u/app/not-core-js/modules/es.array.at.js";', (adapter, prog, lbl) => {
  check(lbl, scanGlobals(adapter, prog).join(','), '');
});

// the PURE half of the same scan: a default-import binding maps to its entry, and the same
// absolute spelling the injector emits under `absoluteImports` has to map to it too
function scanPure(adapter, programPath) {
  const found = [];
  scanExistingCoreJSImports(programPath.node, {
    packages: ['@core-js/pure'],
    pkg: '@core-js/pure',
    mode: 'actual',
    adapter: literalAdapter,
    onPureImport: (entry, name) => found.push(`${ entry }=${ name }`),
  });
  return found;
}

runBoth('pure default import, bare specifier', 'import _at from "@core-js/pure/actual/array/instance/at";', (adapter, prog, lbl) => {
  check(lbl, scanPure(adapter, prog).join(','), 'array/instance/at=_at');
});

runBoth(
  'pure default import, resolved absolute path',
  'import _at from "/home/u/app/node_modules/@core-js/pure/actual/array/instance/at.js";',
  (adapter, prog, lbl) => {
    check(lbl, scanPure(adapter, prog).join(','), 'array/instance/at=_at');
  },
);

runBoth(
  'pure require binding, resolved absolute path',
  'var _at = require("/home/u/app/node_modules/@core-js/pure/actual/array/instance/at.js");',
  (adapter, prog, lbl) => {
    check(lbl, scanPure(adapter, prog).join(','), 'array/instance/at=_at');
  },
);

// the TS `import X = require(...)` shape tsc / esbuild emit for the same pure import
runBoth(
  'pure TS import-equals, resolved absolute path',
  'import _at = require("/home/u/app/node_modules/@core-js/pure/actual/array/instance/at.js");',
  (adapter, prog, lbl) => {
    check(lbl, scanPure(adapter, prog).join(','), 'array/instance/at=_at');
  },
  ['typescript'],
);

// the spelling the injector ACTUALLY emits under `absoluteImports`: a resolved file path (or
// `file://` URL for ESM on Windows) whose DIRECTORY need not be named after the package
// (`@core-js/pure` resolves to `core-js-pure` in a workspace, and a store layout renames again).
// recognising it is what keeps a second pass - or the `pre+post` post pass - from declaring the
// same import twice
runBoth(
  'pure default import, the resolver own ESM absolute spelling',
  `import _at from ${ JSON.stringify(resolveImportPath('@core-js/pure', 'actual/array/instance/at', true, 'import')) };`,
  (adapter, prog, lbl) => {
    check(lbl, scanPure(adapter, prog).join(','), 'array/instance/at=_at');
  },
);

runBoth(
  'pure require binding, the resolver own CJS absolute spelling',
  `var _at = require(${ JSON.stringify(resolveImportPath('@core-js/pure', 'actual/array/instance/at', true, 'require')) });`,
  (adapter, prog, lbl) => {
    check(lbl, scanPure(adapter, prog).join(','), 'array/instance/at=_at');
  },
);

runBoth(
  'pure default import, file URL of the resolver own spelling',
  `import _at from ${ JSON.stringify(toFileUrl(resolveImportPath('@core-js/pure', 'actual/array/instance/at', true, 'import'))) };`,
  (adapter, prog, lbl) => {
    check(lbl, scanPure(adapter, prog).join(','), 'array/instance/at=_at');
  },
);

runBoth(
  'global module, the resolver own ESM absolute spelling',
  `import ${ JSON.stringify(resolveImportPath('core-js', 'modules/es.array.at', true, 'import')) };`,
  (adapter, prog, lbl) => {
    check(lbl, scanGlobals(adapter, prog).join(','), 'es.array.at');
  },
);

runBoth(
  'global module, file URL of the resolver own spelling',
  `import ${ JSON.stringify(toFileUrl(resolveImportPath('core-js', 'modules/es.array.at', true, 'import'))) };`,
  (adapter, prog, lbl) => {
    check(lbl, scanGlobals(adapter, prog).join(','), 'es.array.at');
  },
);

runBoth(
  'global module, the resolver own CJS absolute spelling',
  `require(${ JSON.stringify(resolveImportPath('core-js', 'modules/es.array.at', true, 'require')) });`,
  (adapter, prog, lbl) => {
    check(lbl, scanGlobals(adapter, prog).join(','), 'es.array.at');
  },
);

finish();
