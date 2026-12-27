![logo](https://user-images.githubusercontent.com/2213682/146607186-8e13ddef-26a4-4ebf-befd-5aac9d77c090.png)

<div align="center">

[![fundraising](https://opencollective.com/core-js/all/badge.svg?label=fundraising)](https://opencollective.com/core-js) [![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/zloirock/core-js/blob/master/CONTRIBUTING.md) [![version](https://img.shields.io/npm/v/core-js-compat.svg)](https://www.npmjs.com/package/core-js-compat) [![core-js-compat downloads](https://img.shields.io/npm/dm/core-js-compat.svg?label=npm%20i%20core-js-compat)](https://npm-stat.com/charts.html?package=core-js&package=core-js-pure&package=core-js-compat&from=2014-11-18)

</div>

**I highly recommend reading this: [So, what's next?](https://core-js.io/blog/2023-02-14-so-whats-next)**
---

[`core-js-compat` package](https://github.com/zloirock/core-js/tree/master/packages/core-js-compat) contains data about the necessity of [`core-js`](https://core-js.io) modules and API for getting a list of required core-js modules by browserslist query.

```js
import compat from 'core-js-compat';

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
  modules: [                  // optional list / filter of modules - regex, string or an array of them:
    'core-js/actual',         // - an entry point
    'esnext.array.unique-by', // - a module name (or just a start of a module name)
    /^web\./,                 // - regex that a module name must satisfy
  ],
  exclude: [                  // optional list / filter of modules to exclude, the signature is similar to `modules` option
    'web.atob',
  ],
  version: '3.52',            // used `core-js` version, by default - the latest
  inverse: false,             // inverse of the result - shows modules that are NOT required for the target environment
});

console.log(targets);
/* ->
{
  'es.symbol.async-dispose': { ios: '18.5-18.7', safari: '26.6' },
  'es.symbol.dispose': { ios: '18.5-18.7', safari: '26.6' },
  'es.error.is-error': { ios: '18.5-18.7', safari: '26.6' },
  'es.suppressed-error.constructor': { ios: '18.5-18.7', safari: '26.6' },
  'es.array.includes': { ios: '18.5-18.7', safari: '26.6' },
  ...
  'es.disposable-stack.constructor': { ios: '18.5-18.7', safari: '26.6' },
  'es.iterator.chunks': { chrome: '151', 'chrome-android': '154', edge: '152', ios: '18.5-18.7', safari: '26.6', samsung: '30' },
  'es.iterator.concat': { chrome: '151', 'chrome-android': '154', edge: '152', ios: '18.5-18.7', samsung: '30' },
  ...
  'web.dom-exception.stack': { chrome: '151', 'chrome-android': '154', edge: '152', ios: '18.5-18.7', safari: '26.6', samsung: '30' },
  'web.immediate': { chrome: '151', 'chrome-android': '154', edge: '152', ios: '18.5-18.7', safari: '26.6', samsung: '30' },
  'web.structured-clone': { chrome: '151', 'chrome-android': '154', edge: '152', ios: '18.5-18.7', safari: '26.6', samsung: '30' }
}
*/
```

### `targets` option
`targets` could be [a `browserslist` query](https://github.com/browserslist/browserslist) or a targets object that specifies minimum environment versions to support:
```js
// browserslist query:
'defaults, not IE 11, maintained node versions';
// object (all these fields are optional):
({
  android: '4.0',           // Android WebView version
  bun: '0.1.2',             // Bun version
  chrome: '38',             // Chrome version
  'chrome-android': '18',   // Chrome for Android version
  cloudflare: 'latest',     // Cloudflare Workers
  deno: '1.12',             // Deno version
  edge: '13',               // Edge version
  electron: '5.0',          // Electron framework version
  firefox: '15',            // Firefox version
  'firefox-android': '4',   // Firefox for Android version
  gas: 'latest',            // Google Apps Script (V8)
  hermes: '0.11',           // Hermes version
  ie: '8',                  // Internet Explorer version
  ios: '13.0',              // iOS Safari version
  ladybird: '2026.47.7',    // Ladybird version
  node: 'current',          // NodeJS version, you can use 'current' to set it to the currently used one
  opera: '12',              // Opera version
  'opera-android': '14',    // Opera for Android version
  phantom: '1.9',           // PhantomJS headless browser version
  quest: '5.0',             // Meta Quest Browser version
  'react-native': '0.70',   // React Native version (default Hermes engine)
  rhino: '1.7.13',          // Rhino engine version
  safari: '14.0',           // Safari version
  samsung: '14.0',          // Samsung Internet version
  'yandex-android': '26.8', // Yandex Browser for Android version
  /**
   * `true` adds the minimal versions of all engines that support ES modules to the targets, ignoring the `browsers` target.
   * 'intersect' option keeps only engines that support ES modules in the targets (including the `browsers` target),
   * versions below the minimal ones with ES modules support are raised to them.
   */
  esmodules: true,        // or 'intersect'
  browsers: '> 0.25%',    // Browserslist query or object with target browsers
});
```

For Cloudflare Workers, write the [compatibility date](https://developers.cloudflare.com/workers/configuration/compatibility-dates/) with dots, e.g. `{ cloudflare: '2023.7.1' }` for `2023-07-01`, or use `'latest'` for the latest defaults. The date selects Web API defaults. ECMAScript support follows the current Workers runtime. Custom flags and pinned versions of `workerd` can require additional polyfills.

For [Google Apps Script](https://developers.google.com/apps-script/guides/v8-runtime), use `{ gas: 'latest' }`. This target covers a single snapshot of the V8 runtime. Apps Script does not support ES modules, so `esmodules: 'intersect'` excludes it.

### Additional API:

```js
// equals of the method from the example above
require('core-js-compat/compat')({ targets, modules, version }); // => { list: Array<ModuleName>, targets: { [ModuleName]: { [EngineName]: EngineVersion } } }
// or
require('core-js-compat').compat({ targets, modules, version }); // => { list: Array<ModuleName>, targets: { [ModuleName]: { [EngineName]: EngineVersion } } }

// full compat data:
// For Cloudflare Workers and Google Apps Script, '0' means support without a minimum version or date.
require('core-js-compat/data'); // => { [ModuleName]: { [EngineName]: EngineVersion } }
// or
require('core-js-compat').data; // => { [ModuleName]: { [EngineName]: EngineVersion } }

// map of modules by `core-js` entry points:
require('core-js-compat/entries'); // => { [EntryPoint]: Array<ModuleName> }
// or
require('core-js-compat').entries; // => { [EntryPoint]: Array<ModuleName> }

// full list of modules:
require('core-js-compat/modules'); // => Array<ModuleName>
// or
require('core-js-compat').modules; // => Array<ModuleName>

// the subset of modules which are available in the passed `core-js` version:
require('core-js-compat/get-modules-list-for-target-version')('3.52'); // => Array<ModuleName>
// or
require('core-js-compat').getModulesListForTargetVersion('3.52'); // => Array<ModuleName>
```

If you want to help to improve this data, you could take a look at the related section of [`CONTRIBUTING.md`](https://github.com/zloirock/core-js/blob/master/CONTRIBUTING.md#how-to-update-core-js-compat-data). The visualization of compatibility data and the browser tests runner is available [here](http://zloirock.github.io/core-js/master/compat/), the example:

![compat-table](https://user-images.githubusercontent.com/2213682/217452234-ccdcfc5a-c7d3-40d1-ab3f-86902315b8c3.png)
