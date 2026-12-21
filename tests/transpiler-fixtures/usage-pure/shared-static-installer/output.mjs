import _Promise$try from "@core-js/pure/actual/promise/try";
var _Promise$tryWritten;
// The first call patches the realm, the second patches Promise itself.
// A later call must see the installed method even when the target needs Promise.try.
function put(target) {
  target.try = () => 99, target === Promise && (_Promise$tryWritten = true);
}
put(globalThis);
put(Promise);
export const r = (!_Promise$tryWritten ? {
  try: _Promise$try.bind(Promise)
} : Promise).try(() => 7);