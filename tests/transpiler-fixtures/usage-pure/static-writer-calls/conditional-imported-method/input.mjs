// Test the imported constructor's own slot after a possible delete, including when the entry never supplied it.
import M from '@core-js/pure/actual/map/constructor';
function clear(C) { delete C.groupBy; }
if (flag) clear(M);
const box = { M };
const { M: held } = box;
const { groupBy } = M;
const callable = typeof M.groupBy === 'function' ? 'callable' : 'absent';
export const result = [
  'groupBy' in M,
  callable,
  groupBy?.('a', String)?.get('a')?.[0] ?? null,
  'groupBy' in box.M,
  typeof held.groupBy === 'function' ? 1 : 0,
];
