import compat from '@core-js/compat/compat';

// Compat reports unmatched filters without naming the option. Isolate them only on failure.
function checkFilters(name, options) {
  try {
    compat({ ignoreBrowserslistConfig: true, ...options });
  } catch (error) {
    throw new TypeError(`[core-js] Invalid \`${ name }\` filter: ${ error.message }`, { cause: error });
  }
}

export default function createListModules({ scope, exclude, versions }) {
  return function listModules(targets) {
    try {
      // The planner uses null for a full-range baseline. Skip project config lookup for that range.
      return compat({
        targets: targets ?? { ignoreBrowserslistConfig: true },
        modules: scope,
        exclude,
        version: versions.coreJS,
      }).list;
    } catch (error) {
      if (error instanceof TypeError) {
        checkFilters('exclude', { modules: [], exclude });
        checkFilters('scope', { modules: scope });
      }
      throw error;
    }
  };
}
