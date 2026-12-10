import _Array$of from "@core-js/pure/actual/array/of";
// Flat synth-swap on a plain optional nav parameter default: synthesizes `{ of: _Array$of }`
// directly even when `globalThis.window` may be absent.
export function viaParamFlat({
  of
} = {
  of: _Array$of
}) {
  return of;
}