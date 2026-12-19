// The yielded constructor is the receiver of the later groupBy assignment.
const holder = {};
const args = [{}];
args[Symbol.iterator] = function * () {
  yield holder;
  yield 'C';
  yield Object;
};
Reflect.set(...args);
holder.C.groupBy = () => 81;
export const result = Object.groupBy('a', String);
