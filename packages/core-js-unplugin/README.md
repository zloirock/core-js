![logo](https://user-images.githubusercontent.com/2213682/146607186-8e13ddef-26a4-4ebf-befd-5aac9d77c090.png)

<div align="center">

[![fundraising](https://opencollective.com/core-js/all/badge.svg?label=fundraising)](https://opencollective.com/core-js) [![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/zloirock/core-js/blob/v4/CONTRIBUTING.md) [![version](https://img.shields.io/npm/v/@core-js/unplugin.svg)](https://www.npmjs.com/package/@core-js/unplugin)

</div>

Universal plugin for automatic injection of [`core-js`](https://core-js.io) polyfills. Works with **Vite**, **Webpack**, **Rollup**, **Rolldown**, **esbuild**, **Rspack**, **Rsbuild**, **Bun**, and **Farm** via [unplugin](https://github.com/unjs/unplugin). Powered by [oxc-parser](https://oxc.rs/docs/guide/usage/parser) for fast AST parsing with full TypeScript support.

An alternative to [`@core-js/babel-plugin`](https://www.npmjs.com/package/@core-js/babel-plugin) for projects that don't use Babel.

## Installation

```sh
npm install --save-dev @core-js/unplugin@4.0.0-alpha.1
# For entry-global or usage-global:
npm install core-js@4.0.0-alpha.1
# Or, for usage-pure:
npm install @core-js/pure@4.0.0-alpha.1
```

## Usage

### Vite

```js
// vite.config.js
import coreJS from '@core-js/unplugin/vite';

export default {
  plugins: [coreJS({
    method: 'usage-global',
    version: 'node_modules',
    targets: { chrome: 80 },
  })],
};
```

### Webpack

```js
// webpack.config.js
import coreJS from '@core-js/unplugin/webpack';

export default {
  plugins: [coreJS({
    method: 'usage-global',
    version: 'node_modules',
    targets: { chrome: 80 },
  })],
};
```

### Rolldown / Rollup
```js
// rolldown.config.js / rollup.config.js
import coreJS from '@core-js/unplugin/rolldown'; // or '@core-js/unplugin/rollup'

export default {
  plugins: [coreJS({
    method: 'usage-global',
    version: 'node_modules',
    targets: { chrome: 80 },
  })],
};
```

### esbuild

```js
import * as esbuild from 'esbuild';
import coreJS from '@core-js/unplugin/esbuild';

await esbuild.build({
  plugins: [coreJS({
    method: 'usage-global',
    version: 'node_modules',
    targets: { chrome: 80 },
  })],
});
```

### Rspack

```js
// rspack.config.js
import coreJS from '@core-js/unplugin/rspack';

export default {
  plugins: [coreJS({
    method: 'usage-global',
    version: 'node_modules',
    targets: { chrome: 80 },
  })],
};
```

### Rsbuild

```js
// rsbuild.config.mjs
import { defineConfig } from '@rsbuild/core';
import coreJS from '@core-js/unplugin/rsbuild';

export default defineConfig({
  plugins: [coreJS({
    method: 'usage-global',
    version: 'node_modules',
    targets: { chrome: 80 },
  })],
});
```

### Farm

```js
// farm.config.ts
import coreJS from '@core-js/unplugin/farm';

export default {
  plugins: [coreJS({
    method: 'usage-global',
    version: 'node_modules',
    targets: { chrome: 80 },
  })],
};
```

### Bun

```js
// build.ts
import coreJS from '@core-js/unplugin/bun';

await Bun.build({
  entrypoints: ['./src/index.ts'],
  outdir: './dist',
  plugins: [coreJS({
    method: 'usage-global',
    version: 'node_modules',
    targets: { chrome: 80 },
  })],
});
```

## Methods

The plugin supports three injection methods: `entry-global`, `usage-global`, and `usage-pure`. They work the same way as in [`@core-js/babel-plugin`](https://www.npmjs.com/package/@core-js/babel-plugin).

### `entry-global`

Replaces `import 'core-js/...'` and `require('core-js/...')` with granular module imports for only the polyfills needed by the target environment.

### `usage-global`

Automatically detects usage of features that need polyfilling and injects the required `core-js` modules at the top of each file. No manual imports needed.

### `usage-pure`

Like `usage-global`, but replaces usage of standard library features with imports from `@core-js/pure`, without polluting the global namespace.

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `method` | `string` | **required** | `'entry-global'`, `'usage-global'`, or `'usage-pure'` |
| `version` | `string` | `'node_modules'` | Used `core-js` version, auto-detected from the configured `package` in the project working directory by default. Can be a semver string with minor component like `'4.1'`. Special values: `'node_modules'`, `'package.json'` |
| `targets` | `string` \| `string[]` \| `object` | Project Browserslist config | [Browserslist queries or minimum engine versions](https://github.com/zloirock/core-js/blob/v4/packages/core-js-compat/README.md#targets-option). With no targets or configuration, every used feature is eligible for injection |
| `mode` | `string` | `'actual'` | Entry point layer: `'es'`, `'stable'`, `'actual'`, or `'full'` |
| `package` | `string` | `'core-js'` / `'@core-js/pure'` | Package name for import paths (defaults depend on `method`) |
| `additionalPackages` | `string[]` | `[]` | Additional package names to recognize as `core-js` |
| `include` | `string` \| `RegExp` \| `(string \| RegExp)[]` | `[]` | Force inclusion by module name or pattern. String patterns match the entire module name. Only `usage-pure` also accepts import paths such as `'array/at'` without expanding them into modules |
| `exclude` | `string` \| `RegExp` \| `(string \| RegExp)[]` | `[]` | Exclude polyfills using the same filters as `include` |
| `shouldInjectPolyfill` | `function` | `undefined` | Return the same boolean for a given `(name, defaultShouldInject)` pair across files using this configuration. Results may be reused. Nonempty `include` or `exclude` filters are incompatible with this callback. |
| `configPath` | `string` | auto | Directory to search for browserslist config (for monorepos) |
| `browserslistEnv` | `string` | auto | Browserslist env name (falls back to `production` / `defaults`) |
| `ignoreBrowserslistConfig` | `boolean` | `false` | Do not use browserslist config |
| `absoluteImports` | `boolean` | `false` | Resolve injected imports from the project working directory; missing entries throw. See [custom package exports](https://github.com/zloirock/core-js/blob/v4/packages/core-js-babel-plugin/README.md#absoluteimports). |
| `importStyle` | `string` | auto | `'import'` or `'require'`, auto-detected from surviving ESM syntax and source format if not set |
| `phase` | `'pre' \| 'post' \| 'pre+post'` | `'pre'` | When the plugin runs. `'pre'` - before sibling plugins, with a narrow post stage for compiled Vue/Svelte/Astro/MDX/Markdown/SVX/GJS/GTS components; ordinary JS has one pass and misses siblings' helpers. `'post'` - after siblings, sees helpers but TS stripping and other syntactic transforms by siblings make type inference unreliable, which may cause over-polyfilling. `'pre+post'` - two passes: pre transforms user code with full context, post detects helpers; post may still over-polyfill user code that siblings transformed between passes. On Bun and esbuild, where sibling ordering cannot be enforced, `'pre+post'` falls back to a single `'post'` pass with a one-time warning. Raw components stay excluded on Bun/esbuild. Not configurable for `entry-global`: entries run at pre, with the same narrow component post stage on ordered hosts |
| `debug` | `boolean` | `false` | Print debug output |

String patterns match the entire module name as a regular expression. For example, `'es\\.array\\..*'` matches array modules. A `RegExp` can match part of a name. Each name is tested independently, ignoring `g` and `lastIndex`. The `y` flag requires a match at the start.

Only `usage-pure` accepts entry paths such as `'array/at'`. They select the import path itself without expanding it into modules. The path must exist in the selected `mode`. Both global methods filter individual modules, so use `'es.array.at'` there.

Using the same filter in both options is an error. This includes equivalent paths such as `'array/at'` and `'actual/array/instance/at'`, and expressions such as `/math/g` and `/math/`. When different module patterns overlap, `exclude` wins.

CommonJS sources keep synchronous `require` imports. If core-js is external, the output must provide a compatible loader: use `node-commonjs` externals in webpack/rspack, `platform: 'node'` in Rolldown, or a `createRequire(import.meta.url)` binding named `require` in an esbuild ESM banner. Vite Node library builds must also leave `node:` built-ins external. Incompatible external imports fail the build with a diagnostic; the plugin does not change your external configuration or omit the polyfills. Bundling core-js avoids this restriction.

## Disable comments

You can disable polyfill injection for specific lines or entire files using comments:

```js
// core-js-disable-file -- this file supplies its own polyfills
```

```js
arr.includes(x); // core-js-disable-line -- arr has a custom includes method
```

```js
// core-js-disable-next-line -- custom implementation
arr.includes(x);
```

Both `//` and `/* */` comment styles are supported. The reason after ` -- ` is optional.

## Differences from `@core-js/babel-plugin`

- **No Babel required** - uses [oxc-parser](https://oxc.rs/docs/guide/usage/parser) for parsing
- **Universal** - works with any bundler via unplugin
- **Same data** - uses the same `@core-js/compat` data and `@core-js/polyfill-provider` logic
- **Transform timing** - babel-plugin runs inside Babel's own pipeline and shares a single AST traversal with other Babel transforms (TS, class down-compile, etc.), always seeing the original source. The unplugin runs in the bundler plugin chain alongside separate TS/down-compile plugins; the `phase` option controls where in the chain it sits. The default `'pre'` sees the original source. `'post'` and `'pre+post'` can additionally scan code produced by siblings to catch polyfills in emitted helpers (e.g. `Symbol.iterator` in `_toConsumableArray`), at the cost of losing semantic context siblings may have stripped (type info in particular), which can over-polyfill
- **No Flow support** - oxc-parser does not support Flow syntax

On esbuild, the plugin honors `loader` for file modules and leaves foreign namespaces to their owners. Its `onLoad` cannot run after another loader that already returned a body. Put component compilation in an ordered host when its generated JavaScript needs polyfilling.

Vite's optimized dependency cache is excluded: it may contain core-js itself with package identity erased. Use `optimizeDeps.exclude` for dependencies whose original modules must pass through the plugin. Webpack/rspack assets and `module.noParse` bodies are likewise left to the host; `javascript/auto` without ESM syntax retains CommonJS injection.
