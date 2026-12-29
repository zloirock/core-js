// Test bundles keep every source form, but only unit-pure needs the service namespace export.
import { strictEqual, rejects } from 'node:assert/strict';
import { generateTestsIndex } from '../../scripts/bundle-tests/generate-tests-index.mjs';

const cwd = process.cwd();
const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'core-js-test-index-'));
const helper = "import '../helpers/qunit-helpers';\n\n";
const unitImports = ['es.sample.js', 'esnext.sample.js', 'helpers.sample.js', 'web.sample.js'];
const e2eImports = [...unitImports, 'aa-first.js', 'es-ignored.js', 'es.sample.ts', 'same.js', 'same.ts', 'typed.ts', 'zz-last.js'].sort();
let cleanupFailed = false;
try {
  const scripts = path.join(directory, 'scripts/bundle-tests');
  await fs.ensureDir(scripts);
  process.chdir(scripts);
  for (const [name, options, imports, hook] of [
    ['unit-global', { pkg: 'core-js' }, unitImports, ''],
    ['unit-pure', { pkg: '@core-js/pure' }, unitImports, "\nimport core from '@core-js/pure';\ncore.globalThis.core = core;\ncore.globalThis.PURE = true;\n"],
    [
      'e2e-usage-pure',
      { pkg: '@core-js/pure', filter: /^[a-z]/, extensions: ['.js', '.ts'], exportCore: false },
      e2eImports,
      '',
    ],
  ]) {
    const dir = path.join(directory, 'tests', name);
    await fs.ensureDir(dir);
    for (const file of [...e2eImports.toReversed(), 'es.sample.js.bak', 'index.js', 'README.md', 'ignored.mjs']) {
      await fs.writeFile(path.join(dir, file), '');
    }
    const expected = helper + imports.map(file => `import './${ file }';\n`).join('') + hook;
    await generateTestsIndex({ name, ...options });
    strictEqual(await fs.readFile(path.join(dir, 'index.js'), 'utf8'), expected, `${ name }: imports and service hook`);
    await generateTestsIndex({ name, ...options });
    strictEqual(await fs.readFile(path.join(dir, 'index.js'), 'utf8'), expected, `${ name }: deterministic regeneration`);
  }
  await rejects(generateTestsIndex({ name: 'missing', pkg: '@core-js/pure' }), { code: 'ENOENT' });
} finally {
  try {
    process.chdir(cwd);
  } catch (error) {
    console.error(error);
    cleanupFailed = true;
  }
  try {
    await fs.remove(directory);
  } catch (error) {
    console.error(error);
    cleanupFailed = true;
  }
}
if (cleanupFailed) throw new Error('Failed to clean up the test index check');

// Also check the real caller, not just the generator's option in isolation.
const e2eDirectory = new URL('../e2e-usage-pure/', import.meta.url);
const index = await fs.readFile(new URL('./index.js', e2eDirectory), 'utf8');
const expectedEntries = (await fs.readdir(e2eDirectory))
  .filter(it => (it.endsWith('.js') || it.endsWith('.ts')) && it !== 'index.js' && /^[a-z]/u.test(it))
  .sort()
  .map(it => `import './${ it }';\n`)
  .join('');
strictEqual(index, helper + expectedEntries, 'e2e index must match the directory modules without preloading core');
echo(chalk.green('test-index: 8 checks passed'));
