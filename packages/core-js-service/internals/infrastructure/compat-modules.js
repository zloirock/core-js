import compat from '@core-js/compat/compat';

// the module-list port, declared by the domain: a targets specification to the modules the
// application reaches for and that engine does not have
export default function createListModules({ scope, exclude, versions }) {
  return function listModules(targets) {
    // The planner uses null for a full-range baseline. Skip project config lookup for that range.
    return compat({
      targets: targets ?? { ignoreBrowserslistConfig: true },
      modules: scope,
      exclude,
      version: versions.coreJS,
    }).list;
  };
}
