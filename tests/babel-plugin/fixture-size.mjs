import { deepEqual, match, rejects, throws } from 'node:assert/strict';
import { createTestDirectory } from '../transpiler-differential/temporary-directory.mjs';
import { checkFixtureSize, collectFixtures, defaultShardCount, runShards, visitFixtures } from './fixture-shards.mjs';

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
    FIXTURE_SHARD_INPUT: '',
    FIXTURE_SUBTREE: path.relative(path.join(import.meta.dirname, '../transpiler-fixtures'), broken),
  };
  const failureRun = await $({ cwd: import.meta.dirname, env, quiet: true, timeout: 60_000 })`zx ./index.mjs`;
  match(failureRun.stdout, /unexpected error: .*invalid-fixture-method/u);
  match(failureRun.stdout, /"failed":1/u);

  const script = path.join(directory, 'shard.mjs');
  await fs.writeFile(script, `import { runnerFixtures, emitShardSummary } from ${ JSON.stringify(new URL('./fixture-shards.mjs', import.meta.url).href) };
    const rows = await runnerFixtures('/missing-fixture-directory');
    emitShardSummary({ passed: rows.length, [process.env.FIXTURE_SHARD + '=' + rows.join(',')]: 1 });`);
  deepEqual(await runShards({ script, shards: 2, fixtures: ['a', 'b', 'c'] }), { passed: 3, '0/2=a,c': 1, '1/2=b': 1 });
  await fs.writeFile(script, 'process.exitCode = 7; console.log("early child failure");');
  await rejects(runShards({ script, shards: 1, fixtures: ['x'.repeat(2 ** 22)] }), /code 7.*early child failure/su);
  const marker = '@@FIXTURE-SHARD@@{"passed":1}@@';
  for (const [body, failure] of [
    [`console.log('${ marker }');`],
    [`console.log('child detail\\n${ marker }'); process.exitCode = 7;`, /code 7.*child detail/su],
    ['console.log("no marker");', /produced no result.*no marker/su],
    ['console.log("@@FIXTURE-SHARD@@bad@@");', /invalid counters/u],
    ...['null', '[]', '{"passed":true}', '{"failed":-1}'].map(json => [
      `console.log('@@FIXTURE-SHARD@@${ json }@@');`,
      /invalid counters/u,
    ]),
    [`process.stdout.write(Buffer.from([0xCE])); await new Promise(resolve => setTimeout(resolve, 20));
      process.stdout.write(Buffer.from([0xBB, 0x0A])); process.exitCode = 1;`, /\u{3BB}/u],
    ...process.platform === 'win32' ? [] : [[`console.log('${ marker }'); process.kill(process.pid, 'SIGTERM');`, /signal SIGTERM/u]],
  ]) {
    await fs.writeFile(script, body);
    const result = runShards({ script, shards: 1 });
    if (failure) await rejects(result, failure);
    else deepEqual(await result, { passed: 1 });
  }
  // lists ride along with the counters and concatenate in shard order, whatever their text holds
  await fs.writeFile(script, `const [index] = process.env.FIXTURE_SHARD.split('/');
    console.log('@@FIXTURE-SHARD@@' + JSON.stringify({ passed: 1, rows: [{ index, text: 'a\u2028b @@ c' }] }) + '@@');`);
  deepEqual(await runShards({ script, shards: 2 }), { passed: 2, rows: [{ index: '0', text: 'a\u2028b @@ c' }, { index: '1', text: 'a\u2028b @@ c' }] });
  // Multiple failing shards are waited out and reported together instead of dropping the rest.
  await fs.writeFile(script, 'console.log("boom " + process.env.FIXTURE_SHARD); process.exitCode = 3;');
  await rejects(runShards({ script, shards: 2 }), /boom 0\/2.*boom 1\/2/su);
  // Only the final marker is parsed as counters; earlier marker-like lines are replayed as shard output.
  const earlierMarker = 'earlier @@FIXTURE-SHARD@@{"passed":7}@@';
  const replayParent = path.join(directory, 'replay-parent.mjs');
  // Normalize separators for zx's bash `$'...'` quoting on Windows.
  const replayParentPath = replayParent.replaceAll(path.sep, '/');
  await fs.writeFile(script, `console.log(${ JSON.stringify(earlierMarker) }); console.log(${ JSON.stringify(marker) });`);
  await fs.writeFile(replayParent, `import { deepEqual } from 'node:assert/strict';
    import { runShards } from ${ JSON.stringify(new URL('./fixture-shards.mjs', import.meta.url).href) };
    deepEqual(await runShards({ script: ${ JSON.stringify(script) }, shards: 1 }), { passed: 1 });`);
  const earlierRun = await $({ cwd: import.meta.dirname, quiet: true, timeout: 60_000 })`zx -- ${ replayParentPath }`;
  deepEqual(earlierRun.stdout.trim(), earlierMarker);
  // Fulfilled shards still replay their output (e.g. fixture failure diffs with exit 0) when another shard crashes.
  await fs.writeFile(script, `if (process.env.FIXTURE_SHARD === '0/2') {
    console.log('FAIL soft-fixture');
    console.log('@@FIXTURE-SHARD@@{"passed":0,"failed":1}@@');
  } else {
    console.log('crash 1/2');
    process.exitCode = 3;
  }`);
  await fs.writeFile(replayParent, `import { runShards } from ${ JSON.stringify(new URL('./fixture-shards.mjs', import.meta.url).href) };
    await runShards({ script: ${ JSON.stringify(script) }, shards: 2 });`);
  const replayRun = await $({ cwd: import.meta.dirname, nothrow: true, quiet: true, timeout: 60_000 })`zx -- ${ replayParentPath }`;
  deepEqual(replayRun.exitCode, 1, replayRun.stderr);
  match(replayRun.stderr, /crash 1\/2/u);
  match(replayRun.stdout, /FAIL soft-fixture/u);
  const previousShards = process.env.FIXTURE_SHARDS;
  try {
    process.env.FIXTURE_SHARDS = '4';
    deepEqual(defaultShardCount(10), 1);
    deepEqual(defaultShardCount(10, 1), 4);
    deepEqual(defaultShardCount(2, 1), 2);
    // `cmd.exe` keeps a trailing space in `set FIXTURE_SHARDS=3 && ...`.
    process.env.FIXTURE_SHARDS = ' 3 ';
    deepEqual(defaultShardCount(10, 1), 3);
    for (const invalid of ['0', '-1', '1.5', 'many', '   ', '+2', '0x2', '1e2', '9007199254740992']) {
      process.env.FIXTURE_SHARDS = invalid;
      throws(() => defaultShardCount(10, 1), /invalid FIXTURE_SHARDS/u);
    }
  } finally {
    if (previousShards === undefined) delete process.env.FIXTURE_SHARDS;
    else process.env.FIXTURE_SHARDS = previousShards;
  }
} finally {
  if (previousOverwrite === undefined) delete process.env.OVERWRITE;
  else process.env.OVERWRITE = previousOverwrite;
  try {
    await fs.remove(directory);
  } catch (error) {
    console.error(error);
  }
}
echo(chalk.green('fixture-size: boundaries, exceptions and collection passed'));
