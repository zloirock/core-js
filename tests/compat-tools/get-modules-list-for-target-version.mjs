import { deepEqual, ok, strictEqual, throws } from 'node:assert/strict';
import coerce from 'semver/functions/coerce.js';
import lte from 'semver/functions/lte.js';
import getModulesListForTargetVersion from '@core-js/compat/get-modules-list-for-target-version.js';

const modules = await fs.readJson('packages/core-js-compat/modules.json');
const modulesByVersions = await fs.readJson('packages/core-js-compat/modules-by-versions.json');

const { version: installed } = await fs.readJson('packages/core-js/package.json');
const versions = ['4.0', '4.0.0', '4.0.1', '4.0.0-alpha.1', '4.1', '4.1.0', '4.1.1', 'node_modules'];

ok(getModulesListForTargetVersion('4.0').includes('es.array.at'), '4.0 includes the original Array.prototype.at module');

for (const version of new Set([...versions, ...Object.keys(modulesByVersions)])) {
  const target = coerce(version === 'node_modules' ? installed : version);
  const available = new Set(Object.entries(modulesByVersions)
    .flatMap(([release, names]) => lte(coerce(release), target) ? names : []));
  deepEqual(getModulesListForTargetVersion(version), modules.filter(it => available.has(it)), version);
}

// 'package.json' reads from process.cwd()/package.json — root package.json has no core-js dependency
throws(() => getModulesListForTargetVersion('package.json'), TypeError, 'package.json without core-js dep');

throws(() => getModulesListForTargetVersion(4), TypeError, 'num 4');
throws(() => getModulesListForTargetVersion('4'), TypeError, '4');
throws(() => getModulesListForTargetVersion('3.0'), RangeError, '3.0');
throws(() => getModulesListForTargetVersion('5.0'), RangeError, '5.0');
throws(() => getModulesListForTargetVersion('x'), TypeError, 'x');
throws(() => getModulesListForTargetVersion('*'), TypeError, '*');
throws(() => getModulesListForTargetVersion(), TypeError, 'no arg');

const root = await import('@core-js/compat');
strictEqual(root.getModulesListForTargetVersion, getModulesListForTargetVersion);
strictEqual(root.default.getModulesListForTargetVersion, getModulesListForTargetVersion);

const extensionless = await import('@core-js/compat/get-modules-list-for-target-version');
strictEqual(extensionless.default, getModulesListForTargetVersion);

echo(chalk.green('get-modules-list-for-target-version tested'));
