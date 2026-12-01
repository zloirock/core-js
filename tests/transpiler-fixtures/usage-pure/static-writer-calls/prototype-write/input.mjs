// Writing groupBy on the imported prototype leaves the constructor static eligible for its polyfill.
import M from '@core-js/pure/actual/map/constructor';
function put(x) { x.prototype.groupBy = () => 81; }
put(M);
export const groups = M.groupBy('a', String);
