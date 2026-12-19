// A numeric key (`0`) written via `holder[0] = other` keeps the level whole and guards `Promise`
// on `_ref === _globalThis`.
const other = {};
const holder = { 0: globalThis };
holder[0] = other;
const { 0: { Promise: keptByWrite } } = holder;
export default [keptByWrite];
