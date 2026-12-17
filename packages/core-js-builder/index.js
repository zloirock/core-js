'use strict';
/* eslint-disable no-console -- output */
const { promisify } = require('util');
// TODO: replace by `fs.promises` after dropping NodeJS < 10 support
const writeFile = promisify(require('fs').writeFile);
const { dirname } = require('path');
// TODO: replace by `mkdir` with `recursive: true` after dropping NodeJS < 10.12 support
const mkdirp = promisify(require('mkdirp'));
const webpack = promisify(require('webpack'));
const compat = require('core-js-compat/compat');
const { banner } = require('./config');

function formatSize(source) {
  return `${ (Buffer.byteLength(source) / 1024).toFixed(2) }KB`;
}

function normalizeSummary(unit = {}) {
  let size, modules;
  if (unit === null || typeof unit != 'object') {
    size = modules = !!unit;
  } else {
    size = !!unit.size;
    modules = !!unit.modules;
  } return { size, modules };
}

module.exports = async function ({
  modules = null,
  blacklist = null, // TODO: Obsolete, remove from `core-js@4`
  exclude = [],
  targets = null,
  format = 'bundle',
  filename = null,
  summary = {},
} = {}) {
  if (format === null) format = 'bundle';
  if (!['bundle', 'cjs', 'esm'].includes(format)) throw new TypeError('Incorrect output type');
  if (summary === null) summary = {};
  summary = { comment: normalizeSummary(summary.comment), console: normalizeSummary(summary.console) };

  const TITLE = filename !== null && filename !== undefined ? filename : '`core-js`';
  let script = banner;
  let code = '\n';

  const { list, targets: compatTargets } = compat({ targets, modules, exclude: blacklist || exclude });

  if (list.length) {
    if (format === 'bundle') {
      const assetName = 'core-js.js';
      const { compilation } = await webpack({
        mode: 'none',
        node: {
          global: false,
          process: false,
          setImmediate: false,
        },
        // webpack treats `!` in an entry request as a loader separator.
        resolve: { alias: { 'core-js': dirname(require.resolve('core-js/package.json')) } },
        entry: list.map(it => `core-js/modules/${ it }.js`),
        output: { filename: assetName, hashFunction: 'md5' },
        plugins: [compiler => compiler.hooks.shouldEmit.tap('core-js-builder', () => false)],
      });
      const source = compilation.assets[assetName].source();

      code = `!function (undefined) { 'use strict'; ${
        // compress `__webpack_require__` with `keep_fnames` option
        String(source).replace(/function __webpack_require__/, 'var __webpack_require__ = function ')
      } }();\n`;
    } else {
      function template(it) {
        return format === 'esm'
          ? `import 'core-js/modules/${ it }.js';\n`
          : `require('core-js/modules/${ it }');\n`;
      }
      code = list.map(template).join('');
    }
  }

  if (summary.comment.size) script += `/*\n * size: ${ formatSize(code) }\n */`;
  if (summary.comment.modules) script += `/*\n * modules:\n${ list.map(it => ` * ${ it }\n`).join('') } */`;
  if (code) script += `\n${ code }`;

  if (summary.console.size) {
    console.log(`\u001B[32mbundling \u001B[36m${ TITLE }\u001B[32m, size: \u001B[36m${ formatSize(script) }\u001B[0m`);
  }

  if (summary.console.modules) {
    console.log(`\u001B[32mbundling \u001B[36m${ TITLE }\u001B[32m, modules:\u001B[0m`);
    if (list.length) for (const it of list) {
      console.log(`\u001B[36m${ it + (targets ? ` \u001B[32mfor \u001B[36m${ JSON.stringify(compatTargets[it]) }` : '') }\u001B[0m`);
    } else console.log('\u001B[36mnothing\u001B[0m');
  }

  if (!(filename === null || filename === undefined)) {
    await mkdirp(dirname(filename));
    await writeFile(filename, script);
  }

  return script;
};

module.exports.formatSize = formatSize;
