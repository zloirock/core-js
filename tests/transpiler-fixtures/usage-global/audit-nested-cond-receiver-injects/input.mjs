// Usage-global flags nested proxy leaves when either ternary branch is a global proxy:
// `globalThis.flag ? globalThis : userObj` injects both `es.array.from` and `es.json.stringify`.
const userObj = { Array: { from: () => [] }, JSON: { stringify: () => "" } };
const useGlobal = globalThis.flag;
const { Array: { from }, JSON: { stringify } } = useGlobal ? globalThis : userObj;
from([1]);
stringify({});
