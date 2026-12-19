// A user pure import under a custom binding name seeds alias-chain narrowing
// so `arr.at` picks the array-specific helper.
import MyArrayFrom from '@core-js/pure/actual/array/from';
const arr = MyArrayFrom('hi');
arr.at(-1);
arr.findLast(x => x);
arr.flat();
