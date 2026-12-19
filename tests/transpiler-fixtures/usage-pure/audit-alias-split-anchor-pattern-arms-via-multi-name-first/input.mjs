// Multi-name destructuring from `globalThis` resolves each aliased constructor independently.
var MN1, MN2;
var { Object: MN1, Array: MN2 } = globalThis;
export const viaMultiNameFirst = MN1.getOwnPropertyNames(target2);
export const viaMultiNameSecond = MN2.from(iter);
