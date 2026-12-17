'use strict';
const { resolve } = process.getBuiltinModule('node:path');
const babelConfig = require('../../babel.config');

module.exports = {
  mode: 'none',
  module: {
    rules: [{
      test: /\.js$/,
      exclude: [/node_modules/, resolve(__dirname, '../../packages')],
      use: {
        loader: 'babel-loader',
        options: babelConfig,
      },
    }],
  },
  node: false,
  target: ['node', 'es5'],
  stats: 'errors-warnings',
  output: {
    hashFunction: 'md5',
    path: resolve(__dirname, '../../tests/bundles'),
  },
};
