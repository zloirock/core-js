// A conditional write can replace the array held by an alias before a nested pattern reads it.
// Global usage collects `Array.of` from the conditional branch independently of array-pattern syntax.
let viaBranch = [Object];
if (c) viaBranch = [Array];
const [{ of }] = viaBranch;
export const conditionalWrite = of(1);
