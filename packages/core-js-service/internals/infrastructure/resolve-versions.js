import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { normalizeCoreJSVersion } from '@core-js/compat/helpers';

const require = createRequire(import.meta.url);
const requireFromBuilder = createRequire(import.meta.resolve('@core-js/builder'));

export default function resolveVersions() {
  const { version: coreJS } = requireFromBuilder('core-js/package.json');
  // Validate before dispatching the plan, keeping the full prerelease in cache keys.
  normalizeCoreJSVersion(coreJS);
  return {
    coreJS,
    // Read each unexported manifest beside a public entry point.
    compat: manifest('@core-js/compat/compat'),
    builder: manifest('@core-js/builder'),
  };
}

function manifest(entry) {
  // eslint-disable-next-line import/no-dynamic-require -- the manifest is found beside the entry
  return require(join(dirname(require.resolve(entry)), 'package.json')).version;
}
