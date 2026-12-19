// Config factory for the e2e-usage-pure unplugin legs: the REAL `@core-js/unplugin` webpack
// adapter transforms the suite instead of the `@core-js` babel plugin, while babel-loader keeps
// the TS strip + ES lowering. The adapter applies to the whole module graph (production-shaped,
// `isCoreJSFile` guards the pure sources), so unlike the babel leg the helpers are transformed too.
// `phase` decides where the transform runs relative to babel-loader via webpack `enforce`:
// 'pre+post' straddles it (detection on typed source, emission on lowered text), the default
// single 'pre' completes before it.
import { createRequire } from 'node:module';
import coreJSPlugin from '@core-js/unplugin/webpack';

const require = createRequire(import.meta.url);
const webpack = require('webpack');
const babelLegConfig = require('./webpack.usage-pure-babel.config.js');

const [e2eBabelRule, ...otherRules] = babelLegConfig.module.rules;
const [coreJSPluginEntry, ...loweringPlugins] = e2eBabelRule.use.options.plugins;
if (!Array.isArray(coreJSPluginEntry) || coreJSPluginEntry[0] !== '@core-js') {
  throw new Error('Expected @core-js as the first babel plugin in webpack.usage-pure-babel.config.js');
}
const [, coreJSOptions] = coreJSPluginEntry;

export default function buildConfig(phase) {
  return {
    ...babelLegConfig,
    plugins: [
      coreJSPlugin({
        ...coreJSOptions,
        // babel-loader lowers every test file to CJS AFTER our transform, so the injected
        // specifiers should be `require` too. left to auto-detection the `post` / `pre+post`
        // passes inject ESM `import` into already-lowered CJS text (most side-effect test
        // modules carry no top-level `exports` write for `detectCommonJS` to key on), which
        // forces webpack's harmony-interop codegen onto every injection site - ~380KB of
        // `__WEBPACK_IMPORTED_MODULE_n___default()` wrappers in the post bundle alone
        importStyle: 'require',
        ...phase ? { phase } : {},
      }),
      // phase-conditional test-expectation flags; legs without a flag leave the identifier
      // undefined and the in-test `typeof` guards hold:
      // - E2E_POST_LOWERED ('pre+post' AND 'post'): EMISSION lands on babel-lowered text, so
      //   the post pass soundly polyfills plain member reads that single-pass shape-bails protect
      // - E2E_DETECT_LOWERED ('post' only): DETECTION also ran on the lowered text (types
      //   stripped, classes / optional chains / destructures already helper-soup) - value-add
      //   folds that need the pre-lowering shape never fire and stay native-faithful; the
      //   handful of tests asserting those folds skip
      ...phase === 'pre+post' || phase === 'post' ? [new webpack.DefinePlugin({
        E2E_POST_LOWERED: 'true',
        ...phase === 'post' ? { E2E_DETECT_LOWERED: 'true' } : {},
      })] : [],
    ],
    module: {
      rules: [{
        ...e2eBabelRule,
        use: {
          ...e2eBabelRule.use,
          options: {
            ...e2eBabelRule.use.options,
            plugins: loweringPlugins,
          },
        },
      }, ...otherRules],
    },
  };
}
