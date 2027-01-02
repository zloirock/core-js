import { deepEqual, ok, strictEqual, throws } from 'node:assert/strict';
import coerce from 'semver/functions/coerce.js';
import lte from 'semver/functions/lte.js';
import getEntriesListForTargetVersion from '@core-js/compat/get-entries-list-for-target-version.js';

const entries = await fs.readJson('packages/core-js-compat/entries.json');
const entriesList = Object.keys(entries);
const entriesByVersions = await fs.readJson('packages/core-js-compat/entries-by-versions.json');

const { version: installed } = await fs.readJson('packages/core-js/package.json');
const versions = ['4.0', '4.0.0', '4.0.1', '4.0.0-alpha.1', '4.1', '4.1.0', '4.1.1', 'node_modules'];

ok(getEntriesListForTargetVersion('4.0').includes('es/array/at'), '4.0 includes the original Array.prototype.at entry');

for (const version of new Set([...versions, ...Object.keys(entriesByVersions)])) {
  const target = coerce(version === 'node_modules' ? installed : version);
  const available = new Set(Object.entries(entriesByVersions)
    .flatMap(([release, names]) => lte(coerce(release), target) ? names : []));
  deepEqual(getEntriesListForTargetVersion(version), entriesList.filter(it => available.has(it)), version);
}

// 'package.json' reads from process.cwd()/package.json — root package.json has no core-js dependency
throws(() => getEntriesListForTargetVersion('package.json'), TypeError, 'package.json without core-js dep');

throws(() => getEntriesListForTargetVersion(4), TypeError, 'num 4');
throws(() => getEntriesListForTargetVersion('4'), TypeError, '4');
throws(() => getEntriesListForTargetVersion('3.0'), RangeError, '3.0');
throws(() => getEntriesListForTargetVersion('5.0'), RangeError, '5.0');
throws(() => getEntriesListForTargetVersion('x'), TypeError, 'x');
throws(() => getEntriesListForTargetVersion('*'), TypeError, '*');
throws(() => getEntriesListForTargetVersion(), TypeError, 'no arg');

const root = await import('@core-js/compat');
strictEqual(root.getEntriesListForTargetVersion, getEntriesListForTargetVersion);
strictEqual(root.default.getEntriesListForTargetVersion, getEntriesListForTargetVersion);

const extensionless = await import('@core-js/compat/get-entries-list-for-target-version');
strictEqual(extensionless.default, getEntriesListForTargetVersion);

echo(chalk.green('get-entries-list-for-target-version tested'));
