// The imported constructor shares the patched namespace. The write flag
// must compare the argument with the constructor served to the installer.
import P from '@core-js/pure/actual/promise/constructor';
function put(target) {
  target.try = () => 99;
}
put(globalThis);
if (install) put(Promise);
export const r = P.try(() => 7);
