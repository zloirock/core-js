// A prior-pass null guard whose alternate invokes a served pure static owns its
// matching constructor probe even after optional-chaining lowering turns it into a
// guard conditional, including parenthesized null and void operands.
import self from '@core-js/pure/actual/self';
import resolve from '@core-js/pure/actual/promise/resolve';

let w;
let s;
export const loose = null == (s = (w = self.window) == null ? void 0 : w.Promise) ? void 0 : resolve(1);
export const spec = (null) == (s = (w = self.window) === null || w === void 0 ? (void 0) : (w.Promise)) ? void 0 : resolve(2);
export { s };
