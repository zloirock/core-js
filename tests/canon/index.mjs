import { deepEqual, match, strictEqual } from 'node:assert/strict';
import { stripVTControlCharacters } from 'node:util';

const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'core-js-canon-'));
const bootstrap = path.resolve('scripts/zxi.mjs').replaceAll(path.sep, '/');
// Git hooks can export paths to the caller's repository. Seed sentinel values before
// filtering so clean CI runs still fail if the `GIT_*` strip regresses.
const rawEnv = {
  ...process.env,
  GIT_DIR: process.env.GIT_DIR ?? path.join(directory, 'poison.git'),
  GIT_INDEX_FILE: process.env.GIT_INDEX_FILE ?? path.join(directory, 'poison-index'),
};
const baseEnv = {
  ...Object.fromEntries(Object.entries(rawEnv).filter(([key]) => !/^git_/iu.test(key))),
  HOME: directory,
  USERPROFILE: directory,
  GIT_CONFIG_GLOBAL: path.join(directory, 'gitconfig'),
};
const run = $({ cwd: directory, quiet: true, env: baseEnv });
const pkg = 'packages/core-js-compat';

async function canonRaw(args, status = 0, env = baseEnv) {
  const result = await $({ cwd: directory, quiet: true, env, nothrow: true })`zx -- ${ bootstrap } scripts/canon/index.mjs ${ args }`;
  strictEqual(result.exitCode, status, result.stderr || result.stdout);
  return result;
}

async function canon(args, status = 0) {
  const result = await canonRaw([...args, '--json'], status);
  return JSON.parse(result.stdout);
}

function write(file, source) {
  return fs.outputFile(path.join(directory, file), source);
}

async function find(query) {
  return (await canon(['find', query])).results.map(entry => entry.file);
}

function commit() {
  return run`git -c user.name=canon -c user.email=canon@example.test -c commit.gpgSign=false commit -qm fixture`;
}

function envWithPrependedBin(binDir, extra = {}) {
  const env = { ...baseEnv, ...extra };
  const pathKey = Object.keys(env).find(key => key.toLowerCase() === 'path') ?? 'PATH';
  env[pathKey] = env[pathKey] ? `${ binDir }${ path.delimiter }${ env[pathKey] }` : binDir;
  return env;
}

async function installStubProbe(binDir) {
  const scriptPath = path.join(binDir, 'probe.cjs');
  await fs.outputFile(scriptPath, [
    'const fs = require("node:fs");',
    'const [, , subcommand, pattern, pkgPath] = process.argv;',
    'if (subcommand !== "search") process.exit(2);',
    'if (process.env.CANON_PROBE_LOG) fs.appendFileSync(process.env.CANON_PROBE_LOG, JSON.stringify({ pattern, pkgPath }) + "\\n");',
    'const mode = process.env.CANON_PROBE_MODE || "ok";',
    'if (mode === "fail-one" && pkgPath === "packages/core-js-unplugin") {',
    '  process.stderr.write("stub probe error\\n");',
    '  process.exit(2);',
    '}',
    'if (mode === "bad-json" && pkgPath === "packages/core-js-compat") {',
    '  process.stdout.write("{not-valid-json");',
    '  process.exit(0);',
    '}',
    'if (pkgPath !== "packages/core-js-compat") {',
    '  process.stdout.write(JSON.stringify({ results: [] }));',
    '  process.exit(0);',
    '}',
    'if (process.argv.includes("--format") === false) {',
    '  process.stdout.write("Pattern: x\\n---\\nfull body hit\\n");',
    '  process.exit(0);',
    '}',
    'const renamedFile = process.env.CANON_PROBE_RENAMED;',
    'const results = pattern.startsWith("(resolve AND resolver AND nonexistentxyz)") ? []',
    '  : pattern.startsWith("resolve resolver nonexistentxyz ") ? [',
    '    { file: renamedFile, lines: [1, 1], code: "function wallaby() {}", matched_keywords: ["resolv"] },',
    '  ] : pattern.startsWith("resolve resolver scope ") ? [',
    '    { file: renamedFile, lines: [1, 1], code: "function wallaby() {}", matched_keywords: ["resolv", "scope"] },',
    '    { file: "packages\\\\core-js-compat\\\\trailing.mjs", lines: [5, 5], code: "export function trailingThenOwn() {}", matched_keywords: ["resolv"] },',
    '  ] : pattern.startsWith("version or data ") ? [',
    '    { file: renamedFile, lines: [1, 1], code: "function wallaby() {}", matched_keywords: ["data", "version"] },',
    '  ] : pattern.startsWith("version and version ") ? [',
    '    { file: renamedFile, lines: [1, 1], code: "function wallaby() {}", matched_keywords: ["version"] },',
    '    { file: "packages\\\\core-js-compat\\\\types.d.ts", lines: [1, 1], code: "export declare function version(): void;", matched_keywords: ["version"] },',
    '  ] : [',
    '    { file: renamedFile, lines: [1, 1], code: "function wallaby() {}", matched_keywords: ["resolv"] },',
    '    { file: "packages\\\\core-js-compat\\\\trailing.mjs", lines: [5, 5], code: "export function trailingThenOwn() {}", matched_keywords: ["resolv"] },',
    '    { file: "packages\\\\core-js-compat\\\\src\\\\data.mjs", lines: [1, 1], code: "export default {};", matched_keywords: ["resolv"] },',
    '  ];',
    'process.stdout.write("Using BM25\\n" + JSON.stringify({ results }));',
  ].join('\n'));
  // Always install the POSIX shebang launcher (zx runs Git Bash on Windows, which looks up
  // `probe` without `.cmd`), plus `probe.cmd` on win32 for cmd.exe consumers.
  const binPath = path.join(binDir, 'probe');
  await fs.outputFile(binPath, '#!/usr/bin/env node\nrequire("./probe.cjs");\n');
  await fs.chmod(binPath, 0o755);
  if (process.platform === 'win32') {
    await fs.outputFile(path.join(binDir, 'probe.cmd'), '@node "%~dp0probe.cjs" %*\r\n');
  }
}

try {
  const missing = `${ pkg }/anonymous.js`;
  const documented = `${ pkg }/documented.js`;
  const named = `${ pkg }/named.js`;
  const other = `${ pkg }/other.js`;
  await write(missing, 'export default function () { return [1].map(x => x); }\n');
  await write(documented, '// The public contract.\nexport default\n  () => 1;\n');
  await write(named, 'function kestrel() {}\nexport default kestrel;\n');
  await write(other, 'export { default } from "./anonymous.js";\nconst methods = { default() {} };\n');

  const oldDate = new Date('2000-01-01');
  const namedFile = path.join(directory, named);
  await fs.utimes(namedFile, oldDate, oldDate);
  const contracts = await canon(['contracts']);
  deepEqual(contracts.map(({ file, name, line }) => [file, name, line]), [[missing, 'default', 1], [named, 'kestrel', 1]]);
  const defaults = (await canon(['find', 'default'])).results;
  deepEqual(defaults.filter(entry => entry.exported).map(({ file }) => file).sort(), [missing, documented]);
  const arrow = defaults.find(entry => entry.file === documented);
  strictEqual(arrow.contract, 'The public contract.');
  strictEqual(arrow.line, 3);
  deepEqual(await canon(['dupes']), []);

  // A same-length edit at its original mtime, then an unchanged file under a new path.
  await write(named, 'function wallaby() {}\nexport default wallaby;\n');
  await fs.utimes(namedFile, oldDate, oldDate);
  deepEqual(await find('wallaby'), [named]);
  deepEqual(await find('kestrel'), []);
  const renamed = `${ pkg }/renamed.js`;
  await fs.rename(namedFile, path.join(directory, renamed));
  deepEqual(await find('wallaby'), [renamed]);

  const cacheDir = path.join(directory, '.cache/core-js-canon');
  const [indexName] = await fs.readdir(cacheDir);
  const indexPath = path.join(cacheDir, indexName);
  const { fingerprints } = await fs.readJson(indexPath);
  await fs.writeJson(indexPath, { fingerprints });
  deepEqual(await find('wallaby'), [renamed]);
  await fs.utimes(indexPath, oldDate, oldDate);
  deepEqual(await find('wallaby'), [renamed]);
  strictEqual((await fs.stat(indexPath)).mtimeMs, oldDate.getTime());

  await run`git init -q`;
  strictEqual(
    await fs.realpath(path.resolve(directory, (await run`git rev-parse --git-dir`).stdout.trim())),
    await fs.realpath(path.join(directory, '.git')),
  );
  await run`git config core.quotePath true`;
  await run`git add -- ${ pkg }`;
  strictEqual(
    await fs.realpath(path.resolve(directory, (await run`git rev-parse --git-path index`).stdout.trim())),
    await fs.realpath(path.join(directory, '.git', 'index')),
  );
  await commit();
  const unicode = `${ pkg }/module \u03BB.mjs`;
  await write(unicode, 'export default () => 1;\nexport function wallaby() {}\n');
  async function checkDelta(ref) {
    const { added } = await canon(['delta', ref], 1);
    deepEqual(added.map(({ file, name, line, dups }) => [file, name, line, dups.map(entry => entry.file)]), [
      [unicode, 'default', 1, []],
      [unicode, 'wallaby', 2, [renamed]],
    ]);
  }
  await checkDelta('HEAD');
  await run`git add -- ${ unicode }`;
  await checkDelta('HEAD');
  await commit();
  await checkDelta('HEAD^..HEAD');
  deepEqual((await canon(['delta', 'HEAD'])).added, []);
  await fs.appendFile(path.join(directory, unicode), 'export function trackedEdit() {}\n');
  const { added } = await canon(['delta', 'HEAD'], 1);
  deepEqual(added.map(({ file, name, line }) => [file, name, line]), [[unicode, 'trackedEdit', 3]]);

  await run`git add -- ${ unicode }`;
  await commit();
  const moved = `${ pkg }/renamed \u03BB.mjs`;
  await run`git mv -- ${ unicode } ${ moved }`;
  deepEqual((await canon(['delta', 'HEAD'])).added, []);
  await fs.appendFile(path.join(directory, moved), 'export function afterMove() {}\n');
  await run`git add -- ${ moved }`;
  await commit();
  deepEqual((await canon(['delta', 'HEAD^..HEAD'], 1)).added.map(({ file, name }) => [file, name]), [[moved, 'afterMove']]);

  // Extra positional arguments and invalid refs on `delta` fail with exit 1.
  const extraDelta = await canonRaw(['delta', 'HEAD', 'HEAD^'], 1);
  match(extraDelta.stderr, /usage: canon delta/u);
  match((await canonRaw(['delta', 'missing-ref'], 1)).stderr, /git diff failed/u);
  match((await canonRaw(['delta', 'missing-ref..HEAD'], 1)).stderr, /git diff failed/u);

  // Unstaged moves (exact and with edits) must match staged `git mv`.
  const unstagedMoved = `${ pkg }/unstaged \u03BB.mjs`;
  await fs.rename(path.join(directory, moved), path.join(directory, unstagedMoved));
  deepEqual((await canon(['delta', 'HEAD'])).added, []);
  await fs.appendFile(path.join(directory, unstagedMoved), 'export function unstagedAfterMove() {}\n');
  deepEqual(
    (await canon(['delta', 'HEAD'], 1)).added.map(({ file, name }) => [file, name]),
    [[unstagedMoved, 'unstagedAfterMove']],
  );
  await run`git add -A -- ${ pkg }`;
  deepEqual(
    (await canon(['delta', 'HEAD'], 1)).added.map(({ file, name }) => [file, name]),
    [[unstagedMoved, 'unstagedAfterMove']],
  );
  await commit();

  const locals = `${ pkg }/locals.mjs`;
  const nested = 'function local() {}';
  const outer = `function outer() { ${ nested } }`;
  const block = `{ ${ nested } }`;
  await write(locals, [outer, 'function other() {}', block, ''].join('\n'));
  await run`git add -- ${ locals }`;
  await commit();
  await write(locals, [`function other() { ${ nested } }`, outer, block, block, ''].join('\n'));
  deepEqual((await canon(['delta', 'HEAD'], 1)).added.map(({ name, line }) => [name, line]), [['local', 1], ['local', 4]]);
  await write(locals, [block, 'function other() {}', outer, ''].join('\n'));
  deepEqual((await canon(['delta', 'HEAD'])).added, []);
  await write(locals, [block, 'function other() {}', outer.replace('outer', 'renamed'), ''].join('\n'));
  deepEqual((await canon(['delta', 'HEAD'], 1)).added.map(entry => entry.name), ['renamed']);
  await run`git add -- ${ locals }`;
  await commit();

  // `git mv a b` plus recreating `a` with the same helper must still flag the duplicate;
  // leaving a re-export barrel at `a` must stay clean; recreating `a` after `git rm a` must stay clean.
  const dupSource = `${ pkg }/dup-source.mjs`;
  const dupMoved = `${ pkg }/dup-moved.mjs`;
  await write(dupSource, 'export function duplicatedHelper() { return 1; }\nexport function secondMoved() { return 2; }\n');
  await run`git add -- ${ dupSource }`;
  await commit();
  await run`git mv -- ${ dupSource } ${ dupMoved }`;
  await write(dupSource, 'export * from "./dup-moved.mjs";\n');
  deepEqual((await canon(['delta', 'HEAD'])).added, []);
  await write(dupSource, 'export function duplicatedHelper() { return 1; }\nexport function secondMoved() { return 2; }\n');
  const unstagedDup = await canon(['delta', 'HEAD'], 1);
  deepEqual(
    unstagedDup.added.map(({ file, name, dups }) => [file, name, dups.map(entry => entry.file)]),
    [[dupSource, 'duplicatedHelper', [dupMoved]], [dupSource, 'secondMoved', [dupMoved]]],
  );
  await run`git add -- ${ dupSource }`;
  const stagedDup = await canon(['delta', 'HEAD'], 1);
  deepEqual(
    stagedDup.added.map(({ file, name, dups }) => [file, name, dups.map(entry => entry.file)]),
    [[dupMoved, 'duplicatedHelper', [dupSource]], [dupMoved, 'secondMoved', [dupSource]]],
  );
  await run`git rm -qf -- ${ dupMoved }`;
  await run`git rm -qf -- ${ dupSource }`;
  await write(dupSource, 'export function duplicatedHelper() { return 1; }\nexport function secondMoved() { return 2; }\n');
  deepEqual((await canon(['delta', 'HEAD'])).added, []);
  // Unstaged move with edits on every second long line (Git R072) must still pair with its prior file.
  const longLines = Array.from({ length: 12 }, (_, idx) => `  const line${ idx } = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" + ${ idx };`);
  const longSource = `${ pkg }/long-source.mjs`;
  const longMoved = `${ pkg }/long-moved.mjs`;
  await write(longSource, `export function longMovedFn() {\n${ longLines.join('\n') }\n  return line0;\n}\n`);
  await run`git add -- ${ dupSource } ${ longSource }`;
  await commit();
  await fs.remove(path.join(directory, longSource));
  const editedLongLines = longLines.map((line, idx) => idx % 2 === 1 ? `${ line } // edit` : line);
  await write(longMoved, `export function longMovedFn() {\n${ editedLongLines.join('\n') }\n  return line0;\n}\nexport function addedAfterEditMove() {}\n`);
  deepEqual(
    (await canon(['delta', 'HEAD'], 1)).added.map(({ file, name }) => [file, name]),
    [[longMoved, 'addedAfterEditMove']],
  );
  await run`git add -A -- ${ pkg }`;
  await commit();
  // One deleted file paired 1-to-1 against two identical new files still flags the second copy.
  const dupCopyA = `${ pkg }/dup-copy-a.mjs`;
  const dupCopyB = `${ pkg }/dup-copy-b.mjs`;
  await fs.remove(path.join(directory, dupSource));
  await write(dupCopyA, 'export function duplicatedHelper() { return 1; }\nexport function secondMoved() { return 2; }\n');
  await write(dupCopyB, 'export function duplicatedHelper() { return 1; }\nexport function secondMoved() { return 2; }\n');
  deepEqual(
    (await canon(['delta', 'HEAD'], 1)).added.map(({ file, name, dups }) => [file, name, dups.map(entry => entry.file)]),
    [[dupCopyB, 'duplicatedHelper', [dupCopyA]], [dupCopyB, 'secondMoved', [dupCopyA]]],
  );
  await fs.remove(path.join(directory, dupCopyA));
  await fs.remove(path.join(directory, dupCopyB));
  await write(dupSource, 'export function duplicatedHelper() { return 1; }\nexport function secondMoved() { return 2; }\n');
  await run`git add -- ${ dupSource }`;

  // Deleting an unrelated file with the same helper name must not excuse a brand-new file.
  const unrelatedOld = `${ pkg }/unrelated-old.mjs`;
  const unrelatedNew = `${ pkg }/unrelated-new.mjs`;
  await write(unrelatedOld, [
    '// Old implementation.',
    'export function recycledHelper() {',
    '  const a = 1;',
    '  const b = 2;',
    '  return a + b;',
    '}',
  ].join('\n'));
  await run`git add -- ${ unrelatedOld }`;
  await commit();
  await fs.remove(path.join(directory, unrelatedOld));
  await write(unrelatedNew, [
    '// Completely different module.',
    'export function recycledHelper() {',
    '  const x = "alpha";',
    '  const y = "beta";',
    '  const z = "gamma";',
    '  return x + y + z;',
    '}',
  ].join('\n'));
  deepEqual(
    (await canon(['delta', 'HEAD'], 1)).added.map(({ file, name }) => [file, name]),
    [[unrelatedNew, 'recycledHelper']],
  );
  await run`git add -A -- ${ pkg }`;
  await commit();

  // Eight or more exact-name definitions must not crowd out `near` suggestions.
  const crowded = `${ pkg }/crowded.mjs`;
  const crowdedAdded = `${ pkg }/crowded-added.mjs`;
  await write(crowded, [
    ...Array.from({ length: 8 }, (_, index) => `const box${ index } = { crowdedHelper() { return ${ index }; } };`),
    'export function crowdedHelperExtra() { return 99; }',
  ].join('\n'));
  await run`git add -- ${ crowded }`;
  await commit();
  await write(crowdedAdded, 'export function crowdedHelper() { return 10; }\n');
  const crowdedDelta = await canon(['delta', 'HEAD'], 1);
  const crowdedEntry = crowdedDelta.added.find(entry => entry.file === crowdedAdded && entry.name === 'crowdedHelper');
  strictEqual(crowdedEntry.dups.length, 8);
  strictEqual(crowdedEntry.near.some(entry => entry.name === 'crowdedHelperExtra'), true);
  await run`git add -- ${ crowdedAdded }`;
  await commit();

  // Trailing comments on preceding statements must never become contracts for the next export.
  const trailing = `${ pkg }/trailing.mjs`;
  await write(trailing, [
    'const settings = {}; // Settings for the next run.',
    'export function trailingOnly() {}',
    'const prev = 1; // Trailing noise.',
    '// Real contract.',
    'export function trailingThenOwn() {}',
    '// Above prev.',
    'const mid = 1; // eslint-disable-line',
    'export function trailingDirective() {}',
    'const block = 1; /* multi',
    ' * trailing */',
    'export function multiTrailing() {}',
    '/* same line contract */ /* extra */',
    'export function sameLineStandalone() {}',
    '/**/ /** Reads options. */',
    'export function emptyThenContract() {}',
  ].join('\n'));
  const trailingMissing = (await canon(['contracts'])).filter(entry => entry.file === trailing);
  deepEqual(
    trailingMissing.map(({ name, line }) => [name, line]),
    [['trailingOnly', 2], ['trailingDirective', 8], ['multiTrailing', 11]],
  );
  const trailingFound = (await canon(['find', 'trailing'])).results.filter(entry => entry.file === trailing);
  strictEqual(trailingFound.find(entry => entry.name === 'trailingThenOwn').contract, 'Real contract.');
  const standaloneFound = (await canon(['find', 'standalone'])).results.find(entry => entry.file === trailing);
  strictEqual(standaloneFound.contract, 'same line contract');
  const emptyFirstFound = (await canon(['find', 'emptyThenContract'])).results.find(entry => entry.file === trailing);
  strictEqual(emptyFirstFound.contract, 'Reads options.');

  // Private class methods are indexed under `#name`, tokenized without `#`, and tracked by `delta`.
  const privateFile = `${ pkg }/private-methods.mjs`;
  await write(privateFile, [
    'export class Sample {',
    '  parseItem() {}',
    '  // Private parse contract.',
    '  #parseItem() {}',
    '  #generateRefId() {}',
    '}',
  ].join('\n'));
  const privateGenerate = (await canon(['find', 'generate'])).results.find(entry => entry.file === privateFile);
  deepEqual([privateGenerate.name, privateGenerate.exported], ['#generateRefId', false]);
  const privateParse = (await canon(['find', 'parse item'])).results.filter(entry => entry.file === privateFile);
  deepEqual(
    privateParse.map(({ name, contract }) => [name, contract]),
    [['parseItem', null], ['#parseItem', 'Private parse contract.']],
  );
  strictEqual((await canon(['dupes'])).some(entry => entry.name === 'parseItem' || entry.name === '#parseItem'), false);
  await run`git add -- ${ trailing } ${ privateFile }`;
  await commit();
  await write(privateFile, [
    'export class Sample {',
    '  parseItem() {}',
    '  // Private parse contract.',
    '  #parseItem() {}',
    '  #generateRefId() {}',
    '  #addedPrivate() {}',
    '}',
  ].join('\n'));
  deepEqual(
    (await canon(['delta', 'HEAD'], 1)).added.map(({ file, name }) => [file, name]),
    [[privateFile, '#addedPrivate']],
  );
  await run`git add -- ${ privateFile }`;
  await commit();

  // Textual `find` exercises probe query confirmation, Windows path normalization and error exit codes.
  const binDir = path.join(directory, 'bin');
  const probeLog = path.join(directory, 'probe.jsonl');
  await installStubProbe(binDir);
  const probeEnv = envWithPrependedBin(binDir, {
    CANON_PROBE_LOG: probeLog,
    CANON_PROBE_RENAMED: await fs.realpath(path.join(directory, renamed)),
  });
  const textFind = await canonRaw(['find', 'resolve', 'resolver'], 0, probeEnv);
  const plainStdout = stripVTControlCharacters(textFind.stdout);
  match(plainStdout, /== packages\/core-js-compat ==/u);
  match(plainStdout, /wallaby {2}packages\/core-js-compat\/renamed\.js:1/u);
  match(plainStdout, /trailingThenOwn {2}packages\/core-js-compat\/trailing\.mjs:5/u);
  strictEqual(plainStdout.includes('src/data.mjs'), false);
  strictEqual(plainStdout.includes('\\'), false);
  // Two distinct stems (`resolve resolver scope`): single-keyword `trailingThenOwn` is filtered out.
  const multiStem = stripVTControlCharacters((await canonRaw(['find', 'resolve', 'resolver', 'scope'], 0, probeEnv)).stdout);
  match(multiStem, /wallaby {2}packages\/core-js-compat\/renamed\.js:1/u);
  strictEqual(multiStem.includes('trailingThenOwn'), false);
  // Empty confirming `AND` must drop the original single-stem blocks rather than falling back to them.
  const missedConfirm = stripVTControlCharacters((await canonRaw(['find', 'resolve', 'resolver', 'nonexistentxyz'], 0, probeEnv)).stdout);
  strictEqual(missedConfirm.includes('== packages/core-js-compat =='), false);
  strictEqual(missedConfirm.includes('wallaby'), false);
  // `or` and `and` in lowercase stay normal query words without leaking `.d.ts` files.
  const withOr = stripVTControlCharacters((await canonRaw(['find', 'version', 'or', 'data'], 0, probeEnv)).stdout);
  match(withOr, /wallaby {2}packages\/core-js-compat\/renamed\.js:1/u);
  const withAnd = stripVTControlCharacters((await canonRaw(['find', 'version', 'and', 'version'], 0, probeEnv)).stdout);
  match(withAnd, /wallaby {2}packages\/core-js-compat\/renamed\.js:1/u);
  strictEqual(withAnd.includes('.d.ts'), false);
  await canonRaw(['find', 'scope', 'scope'], 0, probeEnv);
  const fullFind = await canonRaw(['find', 'resolve', 'semver', '--full'], 0, probeEnv);
  match(stripVTControlCharacters(fullFind.stdout), /full body hit/u);
  const loggedQueries = (await fs.readFile(probeLog, 'utf8'))
    .trim()
    .split('\n')
    .map(line => JSON.parse(line))
    .filter(entry => entry.pkgPath === pkg)
    .map(entry => entry.pattern);
  deepEqual(loggedQueries, [
    'resolve resolver AND (ext:js OR ext:mjs)',
    '(resolve AND resolver) AND (ext:js OR ext:mjs)',
    'resolve resolver scope AND (ext:js OR ext:mjs)',
    'resolve resolver nonexistentxyz AND (ext:js OR ext:mjs)',
    '(resolve AND resolver AND nonexistentxyz) AND (ext:js OR ext:mjs)',
    'version or data AND (ext:js OR ext:mjs)',
    'version and version AND (ext:js OR ext:mjs)',
    'scope scope AND (ext:js OR ext:mjs)',
    'resolve semver AND (ext:js OR ext:mjs)',
  ]);
  const partialFail = await canonRaw(['find', 'wallaby'], 1, { ...probeEnv, CANON_PROBE_MODE: 'fail-one' });
  match(partialFail.stderr, /probe failed on packages\/core-js-unplugin/u);
  strictEqual(partialFail.stdout.includes('probe failed'), false);
  match(partialFail.stdout, /== packages\/core-js-compat ==/u);
  const badJson = await canonRaw(['find', 'wallaby'], 1, { ...probeEnv, CANON_PROBE_MODE: 'bad-json' });
  match(badJson.stderr, /probe json failed on packages\/core-js-compat/u);
  strictEqual(badJson.stdout.includes('probe json failed'), false);

  const bindings = `${ pkg }/bindings.mjs`;
  await write(bindings, [
    'export function loadFeature(savedData) { return savedData; }',
    'const methods = { loadFeature() {}, readFeature: () => {} };',
    'const readFeature = function readFeature() {};',
    'export { readFeature as publicFeature };',
    'const moduleData = 0;',
    'if (true) { const blockData = 1; var hoistedData = 2; }',
    'for (let loopData = 0; loopData < 1; loopData++) {}',
    'export { hoistedData };',
    '{ const loadFeature = () => {}; }',
    'function local() { var innerData = 0; }',
    'try { throw 0; } catch (caughtData) { var caughtData = 0, savedData = 1; }',
    'try { throw 0; } catch (caughtFeature) { var caughtFeature = () => {}; }',
    'export { caughtData, caughtFeature };',
    'export var { items: [patternFeature = moduleData], ...patternData } = { items: [] };',
    'var patternFeature = () => {}, patternData = 1;',
  ].join('\n'));
  const missingContracts = (await canon(['contracts'])).filter(entry => entry.file === bindings);
  deepEqual(missingContracts.map(({ name, line }) => [name, line]), [['loadFeature', 1], ['readFeature', 3], ['patternFeature', 15]]);
  const functions = (await canon(['find', 'feature'])).results;
  deepEqual(functions.map(({ name, line, exported }) => [name, line, exported]), [
    ['loadFeature', 1, true],
    ['loadFeature', 2, false],
    ['readFeature', 2, false],
    ['readFeature', 3, true],
    ['readFeature', 3, false],
    ['loadFeature', 9, false],
    ['caughtFeature', 12, false],
    ['patternFeature', 15, true],
  ]);
  const data = (await canon(['find', 'data'])).results;
  deepEqual(data.map(({ name, exported }) => [name, exported]), [
    ['moduleData', false],
    ['hoistedData', true],
    ['savedData', false],
    ['patternData', true],
  ]);
  const delta = await canon(['delta', 'HEAD'], 1);
  deepEqual(delta.added.filter(entry => entry.name.endsWith('Data')).map(entry => entry.name), [
    'moduleData',
    'hoistedData',
    'savedData',
    'patternData',
  ]);
  const peels = `${ pkg }/peels.js`;
  await write(peels, [
    'while (TS_EXPR_WRAPPERS.has(n.type)) n = n.expression;',
    'while (p?.node && TRANSPARENT_EXPR_WRAPPER_TYPES.has(p.node.type)) {',
    '  p = p.get("expression");',
    '}',
    'while (TS_EXPR_WRAPPERS.has(n.type) && keep(n)) n = n.expression;',
    'while (TS_EXPR_WRAPPERS.has(n.type)) walk(n); n = n.expression;',
    'const example = "while (TS_EXPR_WRAPPERS.has(n.type)) n = n.expression";',
    'while (ready() && TS_EXPR_WRAPPERS.has(n.type)) n = n.expression;',
    'while (n.node && TS_EXPR_WRAPPERS.has(n.type)) n = n.expression;',
    'while (TS_EXPR_WRAPPERS.has(p.node.type)) p = p.expression;',
    'while (TS_EXPR_WRAPPERS.has(other.type)) n = n.expression;',
    'while (TS_EXPR_WRAPPERS.has(n.type)) { n = n.expression; log(); }',
    'function wrapCheck(n) {',
    '  return n.type === "ParenthesizedExpression" || n.type === "ChainExpression";',
    '}',
    'const independentA = a.type === "ParenthesizedExpression" || ready;',
    'const independentB = b.type === "ChainExpression";',
    'const threeLines = n.type === "ChainExpression"',
    '  || n.type === "TSAsExpression"',
    '  || n.type === "ParenthesizedExpression";',
    'const guarded = TS_EXPR_WRAPPERS.has(n.type)',
    '  || (n.type === "ParenthesizedExpression" && ok)',
    '  || (n?.type === "ChainExpression" && ok);',
    'switch (n.type) { case "ParenthesizedExpression": case "ChainExpression": break; }',
    'const literalDisjunction = "n.type === \'ParenthesizedExpression\' || n.type === \'ChainExpression\'";',
    'const oneBranch = other || (a.type === "ParenthesizedExpression" && b.type === "ChainExpression");',
    'const yoda = "ChainExpression" === n.type || "ParenthesizedExpression" === n.type;',
  ].join('\n'));
  deepEqual((await canon(['sets'])).hits.filter(hit => hit.file === peels).map(hit => hit.line), [1, 2, 14, 18, 21, 27]);
} finally {
  try {
    await fs.remove(directory);
  } catch (error) {
    console.error(error);
  }
}

echo(chalk.green('canon index and Git delta tested'));
