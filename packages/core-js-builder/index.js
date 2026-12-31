/* eslint-disable no-console -- output */
import { realpath } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify, styleText } from 'node:util';
import compat from '@core-js/compat/compat';
import { banner, getRolldownOptions, MinifyOptions, ModernSyntax } from './config.js';

function sizeInKB(source) {
  return (Buffer.byteLength(source) / 1024).toFixed(2);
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

function importIt(it) {
  return `import 'core-js/modules/${ it }.js';\n`;
}

function requireIt(it) {
  return `require('core-js/modules/${ it }');\n`;
}

function importModules(modules, format = 'esm') {
  return modules.map(format === 'esm' ? importIt : requireIt).join('');
}

export default async function ({
  modules = null,
  exclude = [],
  targets = null,
  configPath,
  ignoreBrowserslistConfig,
  format = 'bundle',
  minify = true,
  filename = null,
  summary = {},
} = {}) {
  format ??= 'bundle';
  if (!['bundle', 'cjs', 'esm'].includes(format)) throw new TypeError('Incorrect output type');

  summary ??= {};
  summary = { comment: normalizeSummary(summary.comment), console: normalizeSummary(summary.console) };

  const TITLE = filename ?? '`core-js`';

  if (typeof TITLE != 'string') throw new TypeError('Incorrect filename');

  let script = banner;
  let code = '\n';

  const { list, targets: compatTargets } = compat({ targets, configPath, ignoreBrowserslistConfig, modules, exclude });

  if (list.length) {
    if (format === 'bundle') {
      // Rolldown's wrappers and ASCII escapes can use ES2015 syntax.
      // Read the targets before the first await so they match those used for module selection.
      const syntax = compat({ targets, configPath, ignoreBrowserslistConfig, modules: ModernSyntax, __external: true }).list;

      const tempDir = await mkdtemp(resolve(tmpdir(), 'core-js-builder-'));
      const templateFile = join(tempDir, 'template.js');
      const bundleFile = join(tempDir, 'bundle.js');

      try {
        await writeFile(templateFile, importModules(list));

        const { build } = await import('rolldown');
        await build({
          ...getRolldownOptions(templateFile, bundleFile),
          // a readable bundle labels modules with their paths relative to `cwd`. Like Rolldown, `realpath`
          // from `node:fs` follows links and keeps the letter case, the one from `node:fs/promises` changes it
          cwd: dirname(await promisify(realpath)(fileURLToPath(import.meta.resolve('core-js/package.json')))),
        });

        code = await readFile(bundleFile, 'utf8');
      } finally {
        await rm(tempDir, { force: true, recursive: true, maxRetries: 4, retryDelay: 20 });
      }

      // without `targets`, SWC looks up the project's Browserslist config itself
      const SWCOptions = { env: { targets: 'defaults', include: syntax.map(it => `transform-${ it }`) } };

      if (minify) Object.assign(SWCOptions, MinifyOptions);

      if (syntax.length || minify) {
        const { transform } = await import('@swc/core');
        SWCOptions.jsc = { ...SWCOptions.jsc, output: { charset: 'ascii' } };
        code = (await transform(code, SWCOptions)).code;
      }

      // swc and rolldown considers output code as a module and drops 'use strict'
      code = `!function () { 'use strict'; ${ code } }();\n`;
    } else {
      code = importModules(list, format);
    }
  }

  if (summary.comment.size) script += `/*\n * size: ${ sizeInKB(code) }KB */`;
  if (summary.comment.modules) script += `/*\n * modules:\n${ list.map(it => ` * ${ it }\n`).join('') } */`;
  if (code) script += `\n${ code }`;

  if (summary.console.size) {
    console.log(styleText('green', `bundling ${ styleText('cyan', TITLE) }, size: ${
      styleText('cyan', sizeInKB(script))
    }KB`));
  }

  if (summary.console.modules) {
    console.log(styleText('green', `bundling ${ styleText('cyan', TITLE) }, modules:`));
    if (list.length) for (const it of list) {
      console.log(styleText('cyan', it + (targets ? styleText('green', ` for ${ styleText('cyan', JSON.stringify(compatTargets[it])) }`) : '')));
    } else console.log(styleText('green', 'nothing'));
  }

  if (filename !== null && filename !== undefined) {
    await mkdir(dirname(filename), { recursive: true });
    await writeFile(filename, script);
  }

  return { script };
}
