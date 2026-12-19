// A TS cast around a real `Symbol.iterator` computed key preserves iterator-method detection.
const arr = [1, 2];
export const realKey = arr[(Symbol.iterator as typeof Symbol.iterator)]();
