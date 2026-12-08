// File pragmas belong before injected tokens; mappings must still name the original token.
/* eslint-disable node/no-sync -- Exercise the synchronous transform and parser contracts. */
import { createTestDirectory } from '../transpiler-differential/temporary-directory.mjs';
import { rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { TraceMap, encodedMappings, originalPositionFor } from '@jridgewell/trace-mapping';
import { parseSync } from 'oxc-parser';
import createPlugin from '../../packages/core-js-unplugin/internals/plugin.js';
import { createChecker } from '../polyfill-provider/harness.mjs';
import { fixtureMappingsError } from './fixture-source-map.mjs';
import { checkLeadingComments } from './leading-comments.mjs';

const { check, checkDeep, checkTruthy, finish } = createChecker('leading-comments-maps');
const options = { version: '4.0', targets: { ie: 11 } };
const methods = ['entry-global', 'usage-global', 'usage-pure'];
function linesOf(text) { return text.split(/\r\n|[\n\r\u2028\u2029]/); }
function entry(method) { return method === 'entry-global' ? 'import "core-js/actual/array/at";\n' : ''; }
const directory = await createTestDirectory('leading-maps-');

function mappedToken(out, token) {
  const before = linesOf(out.code.slice(0, out.code.indexOf(token)));
  return originalPositionFor(new TraceMap(out.map), { line: before.length, column: before.at(-1).length });
}

try {
  const babel = createRequire(import.meta.url)('@babel/core');
  function optionalTokens(code) {
    return babel.parseSync(code, { configFile: false, babelrc: false, parserOpts: { tokens: true } }).tokens
      .filter(token => token.type.label === '?.').map(token => token.loc.start);
  }
  for (const expression of [
    'arr.at?.(0)',
    '((arr.flat()).at?.(0)).flat?.()',
    '((arr.flat()).at /* ?. */\n?.(0)).flat // ?.\n?.()',
  ]) {
    const source = `const arr = [1, 2];\nexport const r = ${ expression };`;
    const output = createPlugin({ ...options, method: 'usage-pure' }).transform(source, '/input.mjs');
    const positions = optionalTokens(source).map(token => [token.line, token.column]);
    const traced = new TraceMap(output.map);
    const calls = optionalTokens(output.code).map(token => {
      const point = originalPositionFor(traced, token);
      return [point.line, point.column];
    });
    check(`source optional call count/${ expression }`, positions.length, expression === 'arr.at?.(0)' ? 1 : 2);
    checkDeep(`original optional call sites/${ expression }`, calls, positions);
  }
  await checkLeadingComments({
    host: 'unplugin',
    compile: (source, method) => createPlugin({ ...options, method }).transform(source, '/view.tsx'),
    directory,
    check,
    checkTruthy,
  });
  {
    const sameTagAmdSrc = '/* core-js-disable-next-line @jsxImportSource react */\n'
      + '/// <amd-module name="View" /> // @jsxImportSource preact\nexport const a = 1;\nexport const v = [1].at(0);\n';
    const sameTagAmdUnplugin = createPlugin({ ...options, method: 'usage-pure' }).transform(sameTagAmdSrc, 'a.ts').code;
    checkTruthy(
      'unplugin/colliding triple-slash amd-module stays above injected import',
      sameTagAmdUnplugin.slice(0, sameTagAmdUnplugin.indexOf('import ')).includes('/// <amd-module name="View" />'),
    );
    check('unplugin/colliding triple-slash amd-module appears once', sameTagAmdUnplugin.match(/<amd-module/gu)?.length, 1);
    check(
      'unplugin/colliding triple-slash amd-module keeps preact last',
      sameTagAmdUnplugin.match(/@jsxImportSource\s+\S+/gu)?.at(-1),
      '@jsxImportSource preact',
    );
    const upperAmdSrc = '/* core-js-disable-next-line @jsxImportSource react */\n'
      + '/// <AMD-MODULE name="View" /> // @license MIT @jsxImportSource preact\nexport const v = [1].at(0);\n';
    const upperAmdOut = createPlugin({ ...options, method: 'usage-pure' }).transform(upperAmdSrc, 'a.ts').code;
    const upperAmdHdr = upperAmdOut.slice(0, upperAmdOut.indexOf('import '));
    checkTruthy(
      'unplugin/preserves uppercase <AMD-MODULE> and @license MIT in header',
      upperAmdHdr.includes('<AMD-MODULE name="View" />') && upperAmdHdr.includes('@license MIT'),
    );
    check(
      'unplugin/keeps single <AMD-MODULE> and single @license',
      `${ upperAmdOut.match(/<AMD-MODULE/gu)?.length }:${ upperAmdOut.match(/@license MIT/gu)?.length }`,
      '1:1',
    );
    const eslintPairSrc = '/* eslint-disable no-alert */\n/* eslint-enable no-alert -- @type with @jsxImportSource preact */\nalert(1);\n[1].at(0);\n';
    const eslintPairOut = createPlugin({ ...options, method: 'usage-pure' }).transform(eslintPairSrc, 'a.js').code;
    checkTruthy(
      'unplugin/keeps eslint-disable before eslint-enable when first lacks JSX',
      eslintPairOut.indexOf('eslint-disable no-alert') !== -1
        && eslintPairOut.indexOf('eslint-disable no-alert') < eslintPairOut.indexOf('eslint-enable no-alert'),
    );
    const eslintTodoSrc = '// eslint-disable-next-line no-warning-comments\n'
      + '/* eslint-disable no-console -- TODO: remove debug logging */\n'
      + '/* eslint-disable no-alert -- @jsxImportSource preact */\nconsole.log([1].at(0));\nalert(1);\n';
    const eslintTodoOut = createPlugin({ ...options, method: 'usage-pure' }).transform(eslintTodoSrc, 'a.js').code;
    const eslintTodoBody = eslintTodoOut.slice(eslintTodoOut.indexOf('import '));
    checkTruthy(
      'unplugin/keeps eslint-disable-next-line glued to suppressed eslint-disable TODO',
      eslintTodoBody.includes('// eslint-disable-next-line no-warning-comments\n/* eslint-disable no-console -- TODO: remove debug logging */'),
    );
    const eslintGapSrc = '/* eslint-disable no-console -- @jsxImportSource preact */\n'
      + '// eslint-disable-next-line no-alert\n/* eslint-enable no-console */\nalert(1);\n[1].at(0);\n';
    const eslintGapOut = createPlugin({ ...options, method: 'usage-pure' }).transform(eslintGapSrc, 'a.js').code;
    checkTruthy(
      'unplugin/keeps eslint-enable under eslint-disable-next-line instead of exposing alert',
      eslintGapOut.includes('// eslint-disable-next-line no-alert\n/* eslint-enable no-console */'),
    );
    const eslintNextLineJsxSrc = '// eslint-disable-next-line no-alert\n/** @jsxImportSource preact */\nalert(1);\n[1].at(0);\n';
    const eslintNextLineJsxOut = createPlugin({ ...options, method: 'usage-pure' }).transform(eslintNextLineJsxSrc, 'a.js').code;
    checkTruthy(
      'unplugin/keeps JSX comment under eslint-disable-next-line so alert stays unsuppressed',
      eslintNextLineJsxOut.slice(eslintNextLineJsxOut.indexOf('import ')).includes('// eslint-disable-next-line no-alert\n/** @jsxImportSource preact */'),
    );
    const denoInlineEslintSrc = '// deno-lint-ignore no-unused-vars\n'
      + '/* eslint-disable no-restricted-imports -- @jsxImportSource preact */ import unused from "banned";\n[1].at(0);\n';
    const denoInlineEslintOut = createPlugin({ ...options, method: 'usage-global' }).transform(denoInlineEslintSrc, 'a.js').code;
    checkTruthy(
      'unplugin/hoists inline eslint-disable sharing line with import under deno-lint-ignore',
      denoInlineEslintOut.slice(0, denoInlineEslintOut.indexOf('import "core-js/')).includes('eslint-disable no-restricted-imports'),
    );
  }
  for (const method of methods) {
    for (const bom of ['', '\uFEFF', '\uFEFF\uFEFF']) {
      const source = `${ bom }export const marker = xs => xs.at(0);\n${ entry(method) }export const tail = marker;`;
      const out = createPlugin({ ...options, method }).transform(source, '/bom.mjs');
      check(`${ method }/bom${ bom.length }/content`, out.map.sourcesContent[0], source);
      checkDeep(
        `${ method }/bom${ bom.length }/position`,
        [mappedToken(out, 'marker').line, mappedToken(out, 'marker').column],
        [1, source.indexOf('marker')],
      );
    }
    for (const separator of ['\n', '\r\n', '\r', '\u2028', '\u2029']) {
      for (const carrier of ['comment', 'string', 'template', 'jsx']) {
        if (carrier === 'string' && /[\n\r]/.test(separator)) continue;
        const prefix = carrier === 'comment' ? `/* first${ separator }last */`
          : carrier === 'string' ? `const text = "first${ separator }last";`
            : carrier === 'template' ? `const text = \`first${ separator }last\`;` : `const text = <box>first${ separator }last</box>;`;
        const source = `${ entry(method) }${ prefix } export const marker = xs => xs.at(0);`;
        const out = createPlugin({ ...options, method }).transform(source, '/separator.tsx');
        const original = linesOf(source.slice(0, source.indexOf('marker')));
        const position = mappedToken(out, 'marker');
        checkDeep(
          `${ method }/${ carrier }/${ JSON.stringify(separator) }/map`,
          [position.line, position.column],
          [original.length, original.at(-1).length],
        );
        check(`${ method }/${ carrier }/${ JSON.stringify(separator) }/parse`, parseSync('/separator.tsx', out.code).errors.length, 0);
      }
    }
    const code = `${ entry(method) }export const marker = xs => xs.at(0);`;
    const before = linesOf(code.slice(0, code.indexOf('marker')));
    const mappings = Array.from({ length: before.length }, () => []);
    mappings[before.length - 1].push([before.at(-1).length, 0, 2, 13]);
    const content = '// original\n\nexport const marker = xs => xs.at(0);';
    const map = { version: 3, names: [], sources: ['../src/original.ts'], sourcesContent: [content], mappings };
    map.mappings = encodedMappings(new TraceMap(map));
    await writeFile(join(directory, 'input.js.map'), JSON.stringify(map));
    for (const url of [
      'input.js.map',
      `data:application/json;base64,${ Buffer.from(JSON.stringify(map)).toString('base64') }`,
      `data:application/json;charset=utf-8,${ encodeURIComponent(JSON.stringify(map)) }`,
    ]) {
      const source = `${ code }\n//# sourceMappingURL=${ url }`;
      const out = createPlugin({ ...options, method }).transform(source, join(directory, 'input.js'));
      const position = mappedToken(out, 'marker');
      checkTruthy(`${ method }/input-map/${ url.slice(0, 30) }/source`, position.source.endsWith('/src/original.ts'));
      checkDeep(`${ method }/input-map/position`, [position.line, position.column], [3, 13]);
      check(`${ method }/input-map/content`, out.map.sourcesContent[0], content);
      check(`${ method }/input-map/consumed comment`, out.code.includes('sourceMappingURL'), false);
    }
    function encoded(value) { return `data:application/json;base64,${ Buffer.from(JSON.stringify(value)).toString('base64') }`; }
    for (const indexed of [false, true]) {
      const inputMap = indexed ? { version: 3, sections: [{ offset: { line: 0, column: 0 }, map }] } : map;
      const out = createPlugin({ ...options, method }).transform(
        `${ code }\n//# sourceMappingURL=missing.map\n/*# sourceMappingURL=${ encoded(inputMap) } */`,
        join(directory, 'input.js'),
      );
      checkDeep(
        `${ method }/last block map/indexed=${ indexed }`,
        [mappedToken(out, 'marker').line, mappedToken(out, 'marker').column],
        [3, 13],
      );
      check(`${ method }/all old map comments removed`, out.code.includes('sourceMappingURL'), false);
    }
    for (const sameLine of [false, true]) {
      const prefix = sameLine ? '     ' : '/* padding */\n';
      const input = prefix + code;
      const marker = linesOf(input.slice(0, input.indexOf('marker')));
      const line = marker.length - 1;
      const column = marker.at(-1).length;
      const leaf = { version: 3, sources: ['original.ts'], names: [], mappings: 'AAEG' };
      const child = { offset: { line, column: line === 0 ? column - 5 : column }, map: leaf };
      const index = { version: 3, sections: [{ offset: { line: 0, column: 5 }, map: { version: 3, sections: [child] } }] };
      const mapped = createPlugin({ ...options, method }).transform(`${ input }\n//# sourceMappingURL=${ encoded(index) }`, join(directory, 'input.js'));
      const location = mappedToken(mapped, 'marker');
      checkDeep(`${ method }/nested section offset/${ sameLine }`, [location.line, location.column], [3, 3]);
    }
    for (const first of [{}, { sourcesContent: [] }, { sourcesContent: [null] }]) {
      const input = `export const a = xs => xs.at(0);\nexport const b = 2;\n${ entry(method) }`;
      const leaf = { version: 3, names: [], mappings: 'aAAA' };
      const index = { version: 3, sections: [
        { offset: { line: 0, column: 0 }, map: { ...leaf, sources: ['first.ts'], ...first } },
        { offset: { line: 1, column: 0 }, map: { ...leaf, sources: ['second.ts'], sourcesContent: ['const b = 2;'] } },
      ] };
      const output = createPlugin({ ...options, method }).transform(`${ input }\n//# sourceMappingURL=${ encoded(index) }`, join(directory, 'input.js'));
      const contents = output.map.sources.map((file, i) => [file.slice(file.lastIndexOf('/') + 1), output.map.sourcesContent[i]]);
      checkDeep(`${ method }/section contents/${ JSON.stringify(first) }`, contents, [['first.ts', null], ['second.ts', 'const b = 2;']]);
    }
    const valid = { version: 3, sources: ['input.js'], names: ['item'] };
    for (const segments of ['AA', '!', 'g', 'AAA', 'AAAA,', 'A,,AAAA', 'AAAA,;', 'ggggggEAAA', 'AAAA;AAgggggggBA', 'ggggggghAAAA']) {
      checkTruthy(`${ method }/reject invalid mapping/${ segments }`, fixtureMappingsError({ ...valid, mappings: segments }, method));
    }
    for (const segments of ['AAAA', 'AAAAA', 'A;AAAA', '+/////DAAA', 'ggggggjgAAAA']) {
      check(`${ method }/accept mapping/${ segments }`, fixtureMappingsError({ ...valid, mappings: segments }, method), null);
    }
    check(`${ method }/synthetic-only map`, Boolean(fixtureMappingsError({ ...valid, mappings: ';' }, method)), method !== 'entry-global');
    for (const indexed of [false, true, 'nested']) for (const decoded of [false, true]) {
      const namedMappings = Array.from({ length: before.length }, () => []);
      namedMappings[before.length - 1].push([before.at(-1).length, 1, 2, 13, 0]);
      const named = {
        version: 3,
        sources: ['unused.ts', '../src/original.ts'],
        names: ['originalMarker'],
        sourcesContent: ['// unused', content],
        ignoreList: [1],
        mappings: namedMappings,
      };
      if (!decoded) named.mappings = encodedMappings(new TraceMap(named));
      let inputMap = indexed ? { version: 3, sections: [{ offset: { line: 0, column: 0 }, map: named }] } : named;
      if (indexed === 'nested') inputMap = { version: 3, sections: [{ offset: { line: 0, column: 0 }, map: inputMap }] };
      const mapped = createPlugin({ ...options, method }).transform(
        `${ code }\n//# sourceMappingURL=${ encoded(inputMap) }`,
        join(directory, 'input.js'),
      );
      const position = mappedToken(mapped, 'marker');
      const label = `${ method }/map metadata/indexed=${ indexed }/decoded=${ decoded }`;
      checkDeep(`${ label }/original`, [position.line, position.column, position.name], [3, 13, 'originalMarker']);
      checkTruthy(`${ label }/ignored source`, mapped.map.ignoreList.includes(mapped.map.sources.indexOf(position.source)));
      checkTruthy(`${ label }/source content`, mapped.map.sourcesContent.includes(content));
    }
    const malformedSegments = [
      [0, 1, 0, 0],
      [0, 2, 0, 0],
      [0, -1, 0, 0],
      [0, 0, 0, 0, 0],
      [0, 0],
      [-1],
      [0, 0, -1, 0],
      [0, 0, 0, 0.5],
      [0, 0, 0, 0, 0, 1],
    ];
    for (const indexed of [false, true]) for (const segment of malformedSegments) {
      // The bad segment is beyond every emitted position: validation must still reject it.
      const broken = { ...map, mappings: [...mappings, [], [segment]] };
      // A dangling local index must not accidentally resolve into the next section's tables.
      const inputMap = indexed ? { version: 3, sections: [
        { offset: { line: 0, column: 0 }, map: broken },
        { offset: { line: 20, column: 0 }, map: { ...map, names: ['tailName'] } },
      ] } : broken;
      const source = `${ code }\n//# sourceMappingURL=${ encoded(inputMap) }`;
      const mapped = createPlugin({ ...options, method }).transform(source, join(directory, 'input.js'));
      const label = `${ method }/malformed ${ JSON.stringify(segment) }/indexed=${ indexed }`;
      check(`${ label }/fallback`, mapped.map.sourcesContent[0], source);
      checkTruthy(`${ label }/directive retained`, mapped.code.includes('sourceMappingURL'));
    }
    for (const offset of [{ line: -1, column: 0 }, { line: 0, column: -1 }, { line: 0.5, column: 0 }, { line: 0 }]) {
      const inputMap = { version: 3, sections: [{ offset, map }] };
      const source = `${ code }\n//# sourceMappingURL=${ encoded(inputMap) }`;
      const mapped = createPlugin({ ...options, method }).transform(source, join(directory, 'input.js'));
      check(`${ method }/invalid section offset ${ JSON.stringify(offset) }`, mapped.map.sourcesContent[0], source);
    }
    for (const inputMap of [{ ...map, mappings: '' }, { version: 3, sections: [] }]) {
      const mapped = createPlugin({ ...options, method }).transform(`${ code }\n//# sourceMappingURL=${ encoded(inputMap) }`, join(directory, 'input.js'));
      check(`${ method }/empty map remains unmapped`, mappedToken(mapped, 'marker').source, null);
      check(`${ method }/empty map consumed`, mapped.code.includes('sourceMappingURL'), false);
    }
    for (const url of [
      'missing.map',
      'https://example.invalid/input.map',
      'data:application/json;base64,broken',
      encoded({ version: 3 }),
      encoded({ ...map, version: 2 }),
      encoded({ version: 3, names: [], sources: [], mappings: 'AAAA' }),
    ]) {
      const source = `${ code }\n//# sourceMappingURL=${ encoded(map) }\n//# sourceMappingURL=${ url }`;
      const out = createPlugin({ ...options, method }).transform(source, join(directory, 'input.js'));
      check(`${ method }/invalid last map keeps transform content`, out.map.sourcesContent[0], source);
      checkTruthy(`${ method }/unconsumed map comment retained`, out.code.includes(url));
    }
    const string = `${ code }\nexport const text = "//# sourceMappingURL=${ encoded(map) }";`;
    const out = createPlugin({ ...options, method }).transform(string, join(directory, 'input.js'));
    check(`${ method }/a string is not a map directive`, out.map.sourcesContent[0], string);
    const reusable = createPlugin({ ...options, method });
    const linked = `${ code }\n//# sourceMappingURL=input.js.map`;
    reusable.transform(linked, join(directory, 'input.js'));
    const updated = { ...map, sourcesContent: [`${ content }\n// updated`] };
    await writeFile(join(directory, 'input.js.map'), JSON.stringify(updated));
    const again = reusable.transform(linked, join(directory, 'input.js'));
    check(`${ method }/rebuild reads the current linked map`, again.map.sourcesContent[0], updated.sourcesContent[0]);
    for (const id of [pathToFileURL(join(directory, 'input.js')).href, 'https://example.invalid/dist/input.js']) {
      const mapped = createPlugin({ ...options, method }).transform(`${ code }\n//# sourceMappingURL=${ encoded(map) }`, id);
      const position = mappedToken(mapped, 'marker');
      check(`${ method }/inline map follows its URL base`, position.source, new URL('../src/original.ts', id).href);
    }
  }
} finally {
  try {
    await rm(directory, { recursive: true, force: true });
  } catch (error) {
    console.error(error);
  }
}
finish();
