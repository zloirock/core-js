// Shared rollup-family warning policy: fails the build on an unresolved specifier by name and
// escalates unplugin's own `this.warn`. In `tests/e2e-libs`, `MISSING_EXPORT` and
// `IMPORT_IS_UNDEFINED` also cover the library's own imports.
const FATAL_WARNINGS = new Set(['UNRESOLVED_IMPORT', 'MISSING_EXPORT', 'IMPORT_IS_UNDEFINED']);
const UNPLUGIN_NAME = 'core-js-unplugin';

export function strictWarn(warning, warn) {
  if (FATAL_WARNINGS.has(warning.code)) throw new Error(`${ warning.code }: ${ warning.message }`);
  if (warning.code === 'PLUGIN_WARNING'
    && (warning.plugin === UNPLUGIN_NAME || warning.plugin?.startsWith(`${ UNPLUGIN_NAME }:`))) {
    throw new Error(`${ warning.plugin }: ${ warning.message }`);
  }
  warn(warning);
}

export async function closeRollupBundle(bundle) {
  try {
    await bundle.close();
  } catch (error) {
    console.warn(`could not close Rollup bundle: ${ error?.message ?? String(error) }`);
  }
}
