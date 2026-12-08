// Shared leading-comment, JSX pragma, license and CRLF assertions run by both emitter suites.
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { transform as lowerJsx } from '@swc/core';
import { parseSync } from 'oxc-parser';
import { transform as transformRolldown } from 'rolldown/experimental';
import { runInWorker } from '../transpiler-differential/realm-runner.mjs';

const methods = ['entry-global', 'usage-global', 'usage-pure'];
function entry(method) { return method === 'entry-global' ? 'import "core-js/actual/array/at";\n' : ''; }

export async function checkLeadingComments({ host, compile, directory, check, checkTruthy, checkEarlierSibling = false }) {
  let serial = 0;
  const licensed = '/*! my-lib | MIT */\nexport function read(Shim) { const result = Promise.withResolvers(); globalThis.Promise = Shim; return result; }';
  const captured = "import { h } from 'preact';\n/** @jsx h */\nexport function Card(Shim) { const { withResolvers } = Promise; "
    + 'globalThis.Promise = Shim; return <b onClick={withResolvers} />; }';
  const licenseOutput = compile(licensed, 'usage-pure').code;
  check(`${ host }/captured slot retains license`, licenseOutput.match(/my-lib \| MIT/gu)?.length, 1);
  const capturedOutput = compile(captured, 'usage-pure').code;
  const loweredCaptured = await lowerJsx(capturedOutput, { jsc: {
    parser: { syntax: 'ecmascript', jsx: true },
    target: 'es2022',
    transform: { react: { runtime: 'classic' } },
  } });
  checkTruthy(`${ host }/captured slot retains JSX factory`, /\bh\("b",/u.test(loweredCaptured.code));

  for (const method of methods) {
    for (const hashbang of ['', '#!/usr/bin/env node\n']) {
      const source = `${ hashbang }/** @jsx h */\n/** @jsxFrag Fragment */\n/** @jsxRuntime classic */\n${ entry(method) }
function h(tag, props, ...children) { return [tag, ...children]; }
const Fragment = 'fragment';
export const r = <><box>{[7].at(0)}</box></>;
export const effects = [];`;
      const result = compile(source, method);
      const code = result?.code ?? source;
      const lowered = await transformRolldown('view.tsx', code, { jsx: { runtime: 'automatic' } });
      const label = `${ host }/${ method }/${ !!hashbang }`;
      check(`${ label }/lowering`, lowered.errors.length, 0);
      checkTruthy(`${ label }/pragma remains leading`, /^#![^\n]*\n\/\*\* @jsx h|^\/\*\* @jsx h/.test(code));
      const file = join(directory, `view-${ serial++ }.mjs`);
      await writeFile(file, lowered.code);
      check(`${ label }/runtime`, await runInWorker(file, { strip: false }), 'OK|["fragment",["box",7]]|[]');
    }
    const automatic = `/** @jsxImportSource custom-jsx */\n${ entry(method) }export const r = <box>{[7].at(0)}</box>;`;
    const output = compile(automatic, method)?.code ?? automatic;
    const lowered = await transformRolldown('view.tsx', output, { jsx: { runtime: 'automatic' } });
    checkTruthy(`${ host }/${ method }/automatic source`, lowered.code.includes('custom-jsx/jsx-runtime'));
    if (checkEarlierSibling) {
      const earlier = compile(automatic, method, true).code;
      checkTruthy(`${ host }/${ method }/earlier sibling keeps file pragma`, earlier.startsWith('/** @jsxImportSource'));
    }
    if (method !== 'entry-global') {
      const disabled = '/** @jsx h\n * core-js-disable-next-line */\nexport const untouched = [7].at(0);\nexport const changed = [7].includes(7);';
      const first = compile(disabled, method)?.code ?? disabled;
      const second = compile(first, method)?.code ?? first;
      checkTruthy(`${ host }/${ method }/mixed pragma keeps opted-out call`, second.includes('[7].at(0)'));
      checkTruthy(`${ host }/${ method }/mixed pragma still injects`, second.includes(method === 'usage-pure' ? 'instance/includes' : 'es.array.includes'));
      const lineDisabled = '// core-js-disable-next-line @jsx h @jsxFrag Fragment\nexport const untouched = [7].at(0);\nexport const changed = [7].includes(7);';
      const lineOut = compile(lineDisabled, method)?.code ?? lineDisabled;
      // eslint-disable-next-line node/no-sync -- Verify emitted syntax with oxc-parser.
      check(`${ host }/${ method }/line mixed pragma parses`, parseSync('/view.tsx', lineOut, { sourceType: 'module' }).errors.length, 0);
      checkTruthy(`${ host }/${ method }/line mixed pragma stays valid single line`, /^\/\/ _ @jsx h @jsxFrag Fragment\r?\n/.test(lineOut));
      checkTruthy(`${ host }/${ method }/line mixed pragma keeps opt-out`, lineOut.includes('[7].at(0)'));
      const noImportLine = '// core-js-disable-next-line @jsx h @jsxFrag Fragment\nexport const untouched = [7].at(0);\n';
      const noImportFirst = compile(noImportLine, method)?.code ?? noImportLine;
      const noImportSecond = compile(noImportFirst, method)?.code ?? noImportFirst;
      check(`${ host }/${ method }/line mixed pragma without import is idempotent`, noImportSecond.match(/@jsx h/gu)?.length, noImportFirst.match(/@jsx h/gu)?.length);
      const emptyBlock = '/* core-js-disable-next-line @jsx */\nexport const untouched = [7].at(0);\nexport const changed = [7].includes(7);';
      check(`${ host }/${ method }/empty mixed block pragma omits empty comment`, (compile(emptyBlock, method)?.code ?? emptyBlock).includes('/**/'), false);
    }
    const late = `${ entry(method) }export const before = 1;\n/** @jsx h */\nexport const after = [7].at(0);`;
    check(`${ host }/${ method }/late pragma is not promoted`, /^\/\*\* @jsx h/.test(compile(late, method)?.code ?? late), false);
  }

  // Real CRLF bytes cannot live in fixtures because .gitattributes normalizes text files to LF.
  const crlfEntry = compile("import 'core-js/actual/array/from';\r\nimport 'core-js/actual/array/at';\r\nconsole.log('ok');\r\n", 'entry-global').code;
  checkTruthy(`${ host }/entry-global/crlf rewrites both entries`, crlfEntry.includes('es.array.from') && crlfEntry.includes('es.array.at'));
  check(`${ host }/entry-global/crlf removes entry specifiers`, crlfEntry.includes('core-js/actual/'), false);
  const crlfLine = compile('const a = arr.at(0);\r\n// core-js-disable-next-line\r\nconst b = arr.at(0);\r\n', 'usage-pure').code;
  checkTruthy(`${ host }/usage-pure/crlf line directive rewrites before`, crlfLine.includes('const a = _at(arr).call(arr, 0)'));
  checkTruthy(`${ host }/usage-pure/crlf line directive skips next line`, crlfLine.includes('const b = arr.at(0)'));
  const crlfBlock = compile('/* core-js-disable-next-line\r\n */\r\narr.includes(x);\r\narr.at(0);\r\n', 'usage-pure').code;
  check(`${ host }/usage-pure/crlf multiline block directive skips includes`, crlfBlock.includes('instance/includes'), false);
  checkTruthy(`${ host }/usage-pure/crlf multiline block directive rewrites at`, crlfBlock.includes('instance/at'));
}
