import { deepEqual, match, rejects, strictEqual, throws } from 'node:assert/strict';
import { mock } from 'node:test';
import { createTestDirectory, removeTestDirectory } from '../transpiler-differential/temporary-directory.mjs';
import { checkFixtureSize, collectFixtures, runShards, visitFixtures } from './fixture-shards.mjs';

const reason = 'The regression requires all nested scopes in one input.';
const directive = `// fixture-size: 31 -- ${ reason }\n`;
checkFixtureSize('', 'empty');
for (const newline of ['\n', '\r\n', '\r', '\u2028', '\u2029']) {
  for (const trailing of ['', newline]) {
    const source = Array(30).fill('// row').join(newline) + trailing;
    checkFixtureSize(source, 'at-limit');
    throws(() => checkFixtureSize(`${ source + newline }// overflow`, 'over-limit'), /has 3[12] lines/u);
  }
  checkFixtureSize(`// fixture-size: 31 -- ${ reason }${ newline }${ Array(30).fill('// row').join(newline) }`, 'indivisible-newline');
}
// Blank lines and comments use the same budget as executable source.
checkFixtureSize(`${ '// row\n'.repeat(29) }\n`, 'blank-at-limit');
throws(() => checkFixtureSize(`${ '// row\n'.repeat(29) }\n\n`, 'blank-over-limit'), /has 31 lines/u);
const source = directive + '// row\n'.repeat(30);
checkFixtureSize(source, 'indivisible');
throws(() => checkFixtureSize(`${ source }// extra\n`, 'over-exception'), /has 32 lines \(limit 31\)/u);
throws(() => checkFixtureSize(`${ directive }// short\n`, 'obsolete'), /no longer needs/u);
throws(() => checkFixtureSize(`// leading\n${ source }`, 'misplaced'), /has 32 lines \(limit 30\)/u);
for (const invalid of [
  '// fixture-size',
  '// fixture-size: 30 -- reason',
  '// fixture-size: 31.5 -- reason',
  '// fixture-size: many -- reason',
  '// fixture-size: 31',
  '// fixture-size: 31 -- ',
  '// fixture-size: 999999999999999999999 -- reason',
]) {
  throws(() => checkFixtureSize(`${ invalid }\n${ '// row\n'.repeat(30) }`, 'malformed'), /invalid fixture-size directive/u);
}

// Exercise the collector itself: nested fixtures and explicit regeneration must use the gate.
// The real runner receives a relative subtree; the OS temp directory can be on another Windows drive.
const directory = await createTestDirectory('fixture-contracts-');
const fixture = path.join(directory, 'nested', 'claim');
const previousOverwrite = process.env.OVERWRITE;
try {
  const invalidPath = directory + String.fromCharCode(0);
  const cleanupWarning = `could not remove ${ invalidPath }:`;
  const warnings = [];
  const originalWarn = console.warn;
  const warn = mock.method(console, 'warn', (...args) => {
    if (typeof args[0] === 'string' && args[0].startsWith(cleanupWarning)) warnings.push(args[0]);
    else originalWarn(...args);
  });
  try {
    const failure = new Error('fixture assertion failed');
    await rejects(async () => {
      try {
        throw failure;
      } finally {
        await removeTestDirectory(invalidPath);
      }
    }, error => error === failure);
    strictEqual(warnings.length, 1);
  } finally {
    warn.mock.restore();
  }
  await fs.outputFile(path.join(fixture, 'input.mjs'), '// row\n'.repeat(30));
  await fs.writeJson(path.join(fixture, 'options.json'), { plugins: [['@core-js', {}]] });
  deepEqual(await collectFixtures(directory), [fixture]);
  await fs.writeFile(path.join(fixture, 'input.mjs'), '// row\n'.repeat(31));
  process.env.OVERWRITE = '1';
  await rejects(collectFixtures(directory), /has 31 lines/u);
  await fs.writeFile(path.join(fixture, 'input.mjs'), source);
  deepEqual(await collectFixtures(directory), [fixture]);
  await fs.writeFile(path.join(fixture, 'input.mjs'), `${ source }// extra\n`);
  await rejects(collectFixtures(directory), /has 32 lines \(limit 31\)/u);
  await fs.writeFile(path.join(fixture, 'input.mjs'), '// fixture-size: 31 -- \n');
  await rejects(collectFixtures(directory), /invalid fixture-size directive/u);
  await fs.writeFile(path.join(fixture, 'input.mjs'), `${ directive }// short\n`);
  await rejects(collectFixtures(directory), /no longer needs/u);
  await fs.writeFile(path.join(fixture, 'input.mjs'), '');
  await fs.outputFile(path.join(fixture, 'support', 'feature', 'index.js'), 'export default 1;');
  const nested = path.join(fixture, 'child');
  await fs.outputFile(path.join(nested, 'input.mjs'), '');
  await rejects(collectFixtures(directory), /must declare plugins/u);
  await fs.writeJson(path.join(nested, 'options.json'), { plugins: [['@core-js', {}]] });
  deepEqual(await collectFixtures(directory), [fixture, nested]);
  const linked = path.join(directory, 'linked-source');
  await fs.outputFile(path.join(linked, 'input.mjs'), '1;');
  await fs.writeJson(path.join(linked, 'options.json'), { plugins: [['@core-js', {}]] });
  const alias = path.join(fixture, 'alias');
  await fs.symlink(linked, alias, 'junction');
  await fs.symlink(fixture, path.join(nested, 'back'), 'junction');
  deepEqual(await collectFixtures(fixture), [fixture, alias, nested]);
  await rejects(visitFixtures(directory, async site => {
    if (site === nested) throw new Error('nested visitor failed');
  }), /nested visitor failed/u);

  // A stale output must show the actual transform error on either Babel version.
  const broken = path.join(directory, 'broken');
  await fs.outputFile(path.join(broken, 'input.mjs'), '[].at(0);');
  await fs.writeFile(path.join(broken, 'output.mjs'), '[].at(0);');
  await fs.writeJson(path.join(broken, 'options.json'), { plugins: [['@core-js', { method: 'invalid-fixture-method' }]] });
  const env = {
    ...process.env,
    OVERWRITE: '',
    FIXTURE_SHARD: '0/1',
    FIXTURE_SUBTREE: path.relative(path.join(import.meta.dirname, '../transpiler-fixtures'), broken),
  };
  const failureRun = await $({ cwd: import.meta.dirname, env, quiet: true, nothrow: true })`zx ./index.mjs`;
  strictEqual(failureRun.exitCode, 1);
  match(failureRun.stdout, /unexpected error: .*invalid-fixture-method/u);
  match(failureRun.stdout, /"failed":1/u);

  const script = path.join(directory, 'shard.mjs');
  await fs.writeFile(script, `import { runnerFixtures, emitShardSummary } from '${ new URL('./fixture-shards.mjs', import.meta.url).href }';
    const rows = await runnerFixtures('/missing-fixture-directory');
    emitShardSummary({ passed: rows.length, [process.env.FIXTURE_SHARD + '=' + rows.join(',')]: 1 });`);
  deepEqual(await runShards({ script, shards: 2, fixtures: ['a', 'b', 'c'] }), { passed: 3, '0/2=a,c': 1, '1/2=b': 1 });
  await fs.writeFile(script, 'process.exitCode = 7; console.log("early child failure");');
  await rejects(runShards({ script, shards: 1, fixtures: ['x'.repeat(2 ** 22)] }), /code 7|input error/u);
  const marker = '@@FIXTURE-SHARD@@{"passed":7}@@';
  const report = 'process.send({ passed: 1 });';
  for (const [body, failure, detail] of [
    [report],
    [`console.log('${ marker }'); ${ report }`],
    [`console.log('child detail'); ${ report } process.exitCode = 7;`, /failed after reporting.*code 7/u, /child detail/u],
    ['console.log("no report");', /produced no result/u, /no report/u],
    [`console.log('${ marker }');`, /produced no result/u],
    ['console.log("@@FIXTURE-SHARD@@bad@@");', /produced no result/u],
    ...['null', '[]'].map(json => [`process.send(${ json });`, /must report exactly one result object/u]),
    ...['{"passed":true}', '{"failed":-1}'].map(json => [
      `process.send(${ json });`,
      /invalid value for shard key/u,
    ]),
    [`process.stdout.write(Buffer.from([0xCE])); await new Promise(resolve => setTimeout(resolve, 20));
      process.stdout.write(Buffer.from([0xBB, 0x0A])); process.exitCode = 1;`, /produced no result/u, /\u{3BB}/u],
    ...process.platform === 'win32' ? [] : [[
      'await new Promise(resolve => process.send({ passed: 1 }, resolve)); process.kill(process.pid, "SIGTERM");',
      /signal SIGTERM/u,
    ]],
  ]) {
    await fs.writeFile(script, body);
    const output = [];
    const result = runShards({ script, shards: 1, print: line => output.push(line) });
    if (failure) await rejects(result, failure);
    else deepEqual(await result, { passed: 1 });
    if (detail) match(output.join('\n'), detail);
  }
} finally {
  if (previousOverwrite === undefined) delete process.env.OVERWRITE;
  else process.env.OVERWRITE = previousOverwrite;
  await removeTestDirectory(directory);
}
echo(chalk.green('fixture-size: boundaries, exceptions and collection passed'));
