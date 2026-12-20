// `Parameters<typeof pluck<string>>[0]` resolves to `string[]`: `arr.at(0)` narrows to
// `_atMaybeArray` and `arr[0].includes('a')` proves `<string>` propagated to the element type.
declare function pluck<T>(items: T[], key: T): T[];
type FirstArg = Parameters<typeof pluck<string>>[0];
declare const arr: FirstArg;
const head = arr.at(0);
const has = arr[0].includes('a');
export { head, has };
