import _Reflect$set from "@core-js/pure/actual/reflect/set";
// Spreading the updated operands installs the replacement method, so Object.groupBy needs no ponyfill.
const args = [Object, 'groupBy', () => 7];
args[2] = () => 19;
_Reflect$set.call(null, ...args);
export const result = Object.groupBy();