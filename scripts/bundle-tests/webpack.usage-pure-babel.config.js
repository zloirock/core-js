'use strict';
const { resolve } = require('node:path');
const baseConfig = require('./webpack.config');
const babelConfig = require('../../babel.config');

const legacyDeletePlugin = require.resolve('./babel-plugin-legacy-delete');

const e2eUsagePure = resolve(__dirname, '../../tests/e2e-usage-pure');

module.exports = {
  ...baseConfig,
  resolve: {
    // extension-less `import './x'` in the generated index must also find `.ts` e2e files
    extensions: ['.js', '.ts', '.json'],
  },
  module: {
    rules: [{
      // test files — apply usage-pure plugin + standard transforms; `.ts` files run the plugin
      // against the TYPED AST first (type-driven dispatch is the point of the TS e2e leg), then
      // strip types before the standard ES transforms
      test: /\.(?:c?js|ts)$/,
      include: e2eUsagePure,
      use: {
        loader: 'babel-loader',
        options: {
          ...babelConfig,
          // CommonJS hosts retain their top-level receiver through module lowering.
          overrides: [{ test: /\.cjs$/, sourceType: 'script' }],
          plugins: [
            ['@core-js', {
              method: 'usage-pure',
              mode: 'full',
              targets: 'IE 11, Chrome>=38, Safari>=7.1, FF>=15',
            }],
            ['@babel/plugin-transform-typescript'],
            ['@babel/plugin-transform-function-name'],
            [legacyDeletePlugin],
            ...babelConfig.plugins,
          ],
          assumptions: {
            ...babelConfig.assumptions,
            // e2e tests need proper Symbol.iterator usage for for-of/spread/destructuring
            iterableIsArray: false,
            skipForOfIteratorClosing: false,
            // Computed data properties must be able to replace an earlier getter.
            setComputedProperties: false,
            setSpreadProperties: false,
            // Object rest must retain enumerable symbol properties.
            objectRestNoSymbols: false,
          },
        },
      },
    }, {
      // everything else — standard transforms only, no polyfill injection. webpack rules are
      // CUMULATIVE: without the suite dir in exclude, its `.js` files would ALSO pass through
      // this rule — and FIRST, lowering spread/for-of under the base `iterableIsArray: true`
      // before the e2e rule's proper-iteration overrides ever see the code. the field override
      // replaces the base exclude wholesale, so the base list is carried over
      ...baseConfig.module.rules[0],
      exclude: [...baseConfig.module.rules[0].exclude, e2eUsagePure],
    }],
  },
};
