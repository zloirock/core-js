import _Reflect$set from "@core-js/pure/actual/reflect/set";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// The yielded constructor is the receiver of the later groupBy assignment.
const holder = {};
const args = [{}];
args[_Symbol$iterator] = function* () {
  yield holder;
  yield 'C';
  yield Object;
};
_Reflect$set(...args);
holder.C.groupBy = () => 81;
export const result = Object.groupBy('a', String);