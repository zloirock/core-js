import { createRequire } from 'node:module';
import builder from '@core-js/builder/package.json' with { type: 'json' };
import { normalizeCoreJSVersion } from '@core-js/compat/helpers';
import compat from '@core-js/compat/package.json' with { type: 'json' };

const requireFromBuilder = createRequire(import.meta.resolve('@core-js/builder'));

export default function resolveVersions() {
  const { version: coreJS } = requireFromBuilder('core-js/package.json');
  // Validate before dispatching the plan, keeping the full prerelease in cache keys.
  normalizeCoreJSVersion(coreJS);
  return {
    coreJS,
    compat: compat.version,
    builder: builder.version,
  };
}
