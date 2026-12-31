![logo](https://user-images.githubusercontent.com/2213682/146607186-8e13ddef-26a4-4ebf-befd-5aac9d77c090.png)

<div align="center">

[![fundraising](https://opencollective.com/core-js/all/badge.svg?label=fundraising)](https://opencollective.com/core-js) [![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/zloirock/core-js/blob/v4/CONTRIBUTING.md) [![version](https://img.shields.io/npm/v/@core-js/builder.svg)](https://www.npmjs.com/package/@core-js/builder)

</div>

**I highly recommend reading this: [So, what's next?](https://core-js.io/blog/2023-02-14-so-whats-next)**
---

Build a custom [`core-js`](https://core-js.io) bundle for the environments you support. The builder uses the [`@core-js/compat`](https://github.com/zloirock/core-js/tree/v4/packages/core-js-compat) filters for `modules` and `exclude` and follows the same [`targets` rules](https://github.com/zloirock/core-js/blob/v4/packages/core-js-compat/README.md#targets-option).

```js
import builder from '@core-js/builder';

const { script } = await builder({
  // entry / module / regex of modules / an array of them, by default - the `actual` entry point
  modules: ['actual', 'esnext.string.dedent', /^esnext\.async-iterator\./],
  // entries / modules to exclude, by default - empty list
  exclude: [/^es\.math\.a/, 'es.number.constructor'],
  // omit targets to use the project Browserslist config
  targets: '> 0.5%, not dead, ie 11',
  // directory to search for browserslist config (for monorepos)
  // configPath: './packages/app',
  // set to `true` to ignore browserslist config
  // ignoreBrowserslistConfig: false,
  // shows summary for the bundle, disabled by default
  summary: {
    // in the console, you can specify the required parts or set `true` to enable all of them
    console: { size: true, modules: false },
    // in the comment in the target file, similarly to `summary.console`
    comment: { size: false, modules: true },
  },
  // output format, 'bundle' by default, can be 'cjs' or 'esm', and in this case
  // the result will not be bundled and will contain imports of required modules
  format: 'bundle',
  // minify the output in the case of format: bundle, `true` by default
  minify: true,
  // optional target filename, if it's missing, a file will not be created
  filename: PATH_TO_MY_COREJS_BUNDLE,
});
```
