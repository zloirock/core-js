import _globalThis from "@core-js/pure/actual/global-this";
import _Promise from "@core-js/pure/actual/promise";
import _Promise$try from "@core-js/pure/actual/promise/try";
// The imported constructor shares the patched namespace. The write flag
// must compare the argument with the constructor served to the installer.
import P from '@core-js/pure/actual/promise/constructor';
var _Promise$tryWritten;
function put(target) {
  target.try = () => 99, target === _Promise && (_Promise$tryWritten = true);
}
put(_globalThis);
if (install) put(_Promise);
export const r = (!_Promise$tryWritten ? {
  try: _Promise$try.bind(P)
} : P).try(() => 7);