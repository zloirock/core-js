![logo](https://user-images.githubusercontent.com/2213682/146607186-8e13ddef-26a4-4ebf-befd-5aac9d77c090.png)

<div align="center">

[![fundraising](https://opencollective.com/core-js/all/badge.svg?label=fundraising)](https://opencollective.com/core-js) [![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/zloirock/core-js/blob/v4/CONTRIBUTING.md) [![version](https://img.shields.io/npm/v/@core-js/compat.svg)](https://www.npmjs.com/package/@core-js/compat) [![@core-js/compat downloads](https://img.shields.io/npm/dm/@core-js/compat.svg?label=npm%20i%20@core-js/compat)](https://npm-stat.com/charts.html?package=core-js&package=@core-js/pure&package=@core-js/compat&from=2014-11-18)

</div>

**I highly recommend reading this: [So, what's next?](https://core-js.io/blog/2023-02-14-so-whats-next)**
---

[`@core-js/compat` package](https://github.com/zloirock/core-js/tree/v4/packages/core-js-compat) contains data about the necessity of [`core-js`](https://core-js.io) modules and API for getting a list of required core-js modules by browserslist query.

```js
import compat from '@core-js/compat';

const {
  list,                       // array of required modules
  targets,                    // object with targets for each module
} = compat({
  targets: {                  // or a browserslist query like '> 1%', see below
    chrome: '151',
    'chrome-android': '154',
    edge: '152',
    ios: '18.5-18.7',
    safari: '26.6',
    samsung: '30',
  },
  // when `targets` is omitted, use BROWSERSLIST, BROWSERSLIST_CONFIG, or the project Browserslist config
  configPath: './packages/app', // directory to search for browserslist config (for monorepos)
  ignoreBrowserslistConfig: false, // set to `true` to ignore browserslist config
  modules: [                  // optional list / filter of modules - regex, string or an array of them:
    'actual',                 // - an entry point
    'esnext.string.dedent',   // - a module name
    'es\\.math\\..*',         // - regex source matching the entire module name
    /^web\./,                 // - regex that a module name must satisfy
    // a regex is tested against each module name on its own: `g` and `lastIndex` have no effect,
    // `y` anchors the match at the start of the name, the regex itself is left unchanged
  ],
  exclude: [                  // optional list / filter of modules to exclude, the signature is similar to `modules` option
    'web.atob',
  ],
  version: '4.0',             // used `core-js` version, by default - the latest
  // special values: 'node_modules' - reads the installed core-js version, resolving from the working directory
  //                 'package.json' - reads the dependency range from the working directory's package.json
  inverse: false,             // inverse of the result - shows modules that are NOT required for the target environment
});

console.log(targets);
/* ->
{
  'es.symbol.async-dispose': { ios: '18.5-18.7', safari: '26.6' },
  'es.symbol.dispose': { ios: '18.5-18.7', safari: '26.6' },
  ...
  'es.error.is-error': { ios: '18.5-18.7', safari: '26.6' },
  'es.suppressed-error.constructor': { ios: '18.5-18.7', safari: '26.6' },
  ...
  'es.array.includes': { ios: '18.5-18.7', safari: '26.6' },
  ...
  'es.disposable-stack.constructor': { ios: '18.5-18.7', safari: '26.6' },
  'es.iterator.chunks': { chrome: '151', 'chrome-android': '154', edge: '152', ios: '18.5-18.7', safari: '26.6', samsung: '30' },
  'es.iterator.concat': { chrome: '151', 'chrome-android': '154', edge: '152', ios: '18.5-18.7', samsung: '30' },
  ...
  'web.dom-exception.stack': { chrome: '151', 'chrome-android': '154', edge: '152', ios: '18.5-18.7', safari: '26.6', samsung: '30' },
  'web.set-immediate': { chrome: '151', 'chrome-android': '154', edge: '152', ios: '18.5-18.7', safari: '26.6', samsung: '30' },
  'web.structured-clone': { chrome: '151', 'chrome-android': '154', edge: '152', ios: '18.5-18.7', safari: '26.6', samsung: '30' }
}
*/
```

Both `modules` and `exclude` accept one filter or an array. Only `null` and `undefined` select the defaults (`actual` and an empty list, respectively). An empty array selects nothing. Empty strings and missing array elements are invalid.

A string names an exact module or an entry point first. Otherwise, it is a regular expression source matched against the whole module name. Escape literal dots in JavaScript strings. For example, `'es\\.array\\..*'` selects array modules, while `'es.array.*'` also matches `es.array-buffer.*`. An entry point expands to its modules before `exclude` is applied.

### `targets` option

A module is required if at least one target needs it. Specify the environments you support with a [Browserslist query](https://github.com/browserslist/browserslist) such as `'defaults, not IE 11, maintained node versions'`, an array of queries such as `['ie 11', 'chrome 80']`, or an object of minimum versions.

Use `browsers` inside the object to combine a query, an array of queries or another map of engine versions with individual targets. For example, `{ browsers: 'chrome 80, firefox 68', chrome: 100 }` targets Chrome 80 and Firefox 68. When an engine appears more than once, the lowest version wins.

Engine names are case-insensitive. Aliases such as `ff` for `firefox` and `ios_saf` for `ios` also work. `compat` ignores engines it does not track.

Use numbers or strings for versions. Quote versions with more than one dot or significant trailing zeros, such as `'10.10'`. `compat` treats `'latest'` and `'tp'` (Safari Technology Preview) as newer than all numeric versions in its compatibility data, including unreleased versions. To target a released version, specify its version number. All fields are optional.

```ts
({
  android: '38',            // Android WebView version
  bun: '0.4.0',             // Bun version
  chrome: '38',             // Chrome version
  'chrome-android': '38',   // Chrome for Android version
  cloudflare: 'latest',     // Cloudflare Workers
  deno: '1.12',             // Deno version
  edge: '13',               // Edge version
  electron: '5.0',          // Electron framework version
  firefox: '15',            // Firefox version
  'firefox-android': '15',  // Firefox for Android version
  gas: 'latest',            // Google Apps Script (V8)
  hermes: '0.11',           // Hermes version
  ie: '11',                 // Internet Explorer version
  ios: '13.0',              // iOS Safari version
  ladybird: '2026.47.7',    // Ladybird version
  node: 'current',          // NodeJS version, you can use 'current' to set it to the currently used one
  opera: '25',              // Opera version
  'opera-android': '25',    // Opera for Android version
  quest: '5.0',             // Meta Quest Browser version
  'react-native': '0.70',   // React Native version (default Hermes engine)
  rhino: '1.7.13',          // Rhino engine version
  safari: '14.0',           // Safari version
  samsung: '14.0',          // Samsung Internet version
  'yandex-android': '26.8', // Yandex Browser for Android version
  browsers: '> 0.25%',      // Browserslist queries or a map of engine versions
  esmodules: true | 'intersect' | false,
});
```

For Cloudflare Workers, write the [compatibility date](https://developers.cloudflare.com/workers/configuration/compatibility-dates/) with dots, e.g. `{ cloudflare: '2023.7.1' }` for `2023-07-01`, or use `'latest'` for the latest defaults. The date selects Web API defaults. ECMAScript support follows the current Workers runtime. Custom flags and pinned versions of `workerd` can require additional polyfills.

For [Google Apps Script](https://developers.google.com/apps-script/guides/v8-runtime), use `{ gas: 'latest' }`. This target covers a single snapshot of the V8 runtime. Apps Script does not support ES modules, so `esmodules: 'intersect'` excludes it.

#### Browserslist configuration

If you omit `targets`, `compat` and `@core-js/builder` use `BROWSERSLIST`, the file named by `BROWSERSLIST_CONFIG`, or the project's Browserslist configuration. Set `configPath` to start the search in a particular directory or `ignoreBrowserslistConfig: true` to skip it. Both options apply only when you omit `targets`.

An explicit query or engine list replaces the project configuration. Empty settings such as `{}`, `{ browsers: '' }` and `{ esmodules: false }` still trigger lookup from the working directory. An empty array (`[]` or `{ browsers: [] }`) explicitly selects no browsers.

If no known engines remain, `compat` and `@core-js/builder` treat all selected modules as required. This includes omitting `targets` when Browserslist finds no query for the current environment. In these cases, `compat` with `inverse: true` returns an empty list.

#### ES modules

- `esmodules: true` adds the earliest versions of all engines with ES module support. It ignores `browsers` and the project configuration. Individual engine targets still count.
- `esmodules: 'intersect'` drops engines without ES module support and raises older versions to the first version with support. For example, `{ browsers: 'ie 11, chrome 56, firefox 68', esmodules: 'intersect' }` targets Chrome 61 and Firefox 68.
- `esmodules: false` (the default) leaves the targets unchanged.

With `{ esmodules: 'intersect' }` alone, `compat` filters the project's Browserslist targets. It uses `defaults` only when Browserslist returns no query for the current environment. An empty list stays empty. If the configuration lists only IE 11, the intersection is empty and all selected modules are required.

#### Plugin options

`@core-js/babel-plugin` and `@core-js/unplugin` honor `configPath`, `browserslistEnv` and `ignoreBrowserslistConfig` when a `targets` object requests lookup. If the automatic lookup yields no supported engines, including after intersection, every used feature is eligible for injection.

Both plugins also pass `configPath` to Browserslist for explicit queries such as `browserslist config` and `extends`. An empty `browserslistEnv` leaves environment selection to Browserslist.

Both plugins reject `targets: ''`, `targets: []` and explicit targets that resolve to no supported engines. With lookup disabled, supply a query or individual engines to use `'intersect'`.

### Additional API:

```js
// The same function is also available as a separate entry point:
import compat from '@core-js/compat/compat';
compat({ targets, modules, version }); // => { list: Array<ModuleName>, targets: { [ModuleName]: { [EngineName]: EngineVersion } } }

// full compat data:
// For Cloudflare Workers and Google Apps Script, '0' means support without a minimum version or date.
import data from '@core-js/compat/data' with { type: 'json' };
// => { [ModuleName]: { [EngineName]: EngineVersion } }

// map of modules by `core-js` entry points:
import entries from '@core-js/compat/entries' with { type: 'json' };
// => { [EntryPoint]: Array<ModuleName> }

// full list of modules:
import modules from '@core-js/compat/modules' with { type: 'json' };
// => Array<ModuleName>

// the subset of entries which available in the passed `core-js` version:
import getEntriesListForTargetVersion from '@core-js/compat/get-entries-list-for-target-version';
getEntriesListForTargetVersion('4.0'); // => Array<EntryName>

// the subset of modules which are available in the passed `core-js` version:
import getModulesListForTargetVersion from '@core-js/compat/get-modules-list-for-target-version';
getModulesListForTargetVersion('4.0'); // => Array<ModuleName>

// built-in definitions - globals, static and instance members mapped to polyfill entry paths (used by `@core-js/babel-plugin` and `@core-js/unplugin`):
import builtInDefinitions from '@core-js/compat/built-in-definitions' with { type: 'json' };
// => { globals, statics, instance }

// known return types for built-in members (used by `@core-js/babel-plugin` and `@core-js/unplugin` for type inference):
import knownBuiltInReturnTypes from '@core-js/compat/known-built-in-return-types' with { type: 'json' };
// => { staticMethods, staticProperties, instanceMethods, instanceProperties, ... }
```

If you want to help to improve this data, you could take a look at the related section of [`CONTRIBUTING.md`](https://github.com/zloirock/core-js/blob/v4/CONTRIBUTING.md#how-to-update-core-jscompat-data). The visualization of compatibility data and the browser tests runner is available [here](http://zloirock.github.io/core-js/v4/compat/), the example:

![compat-table](https://user-images.githubusercontent.com/2213682/217452234-ccdcfc5a-c7d3-40d1-ab3f-86902315b8c3.png)
