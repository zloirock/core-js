// Flat synth-swap on a plain optional nav parameter default: synthesizes `{ of: _Array$of }`
// directly even when `globalThis.window` may be absent.
export function viaParamFlat({ of } = globalThis.window?.Array) { return of; }
