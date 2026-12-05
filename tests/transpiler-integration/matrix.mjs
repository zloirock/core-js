// The matrix both bundler suites drive: the injection methods, the phases each one supports and the
// options that select them. No dependencies, so `tests/e2e-libs` imports it without installing this
// directory. Spelled out rather than read off the plugin: an axis derived from the code under test
// stops covering whatever that code drops.

export const METHODS = ['entry-global', 'usage-global', 'usage-pure'];
export const PROVIDERS = ['babel-plugin', 'unplugin'];
const PHASES = ['pre', 'post', 'pre+post'];

// an unknown value would fall into an "everything else" branch and run green under a wrong label
function checkAxis(axis, value, covered) {
  if (!covered.includes(value)) {
    throw new Error(`unknown ${ axis } '${ value }' - this matrix covers ${ covered.join(', ') }`);
  }
}

// `[undefined]` is a pair without a phase axis: `entry-global` expands the entry whatever the phase,
// and `@core-js/babel-plugin` runs inside the Babel pass
export function phasesFor(method, provider = 'unplugin') {
  checkAxis('method', method, METHODS);
  checkAxis('provider', provider, PROVIDERS);
  return provider === 'babel-plugin' || method === 'entry-global' ? [undefined] : PHASES;
}

// `targets` is the caller's. `'node_modules'` is the installed core-js, the workspace one both suites
// bundle: a literal version would go stale in silence after a bump of the runtime.
export function pluginOpts(method, phase, extra) {
  checkAxis('method', method, METHODS);
  // a falsy invalid phase would select the plugin's default `pre` under another label
  if (phase !== undefined && !PHASES.includes(phase)) {
    throw new Error(`unknown phase '${ phase }' - this matrix covers ${ PHASES.join(', ') }`);
  }
  return { method, version: 'node_modules', mode: 'full', ...extra, ...phase && { phase } };
}
