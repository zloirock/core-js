// Unknown runtime condition (`globalThis.flag`) with an outer `...rest`: without `...rest`,
// `Array.from` would mirror `_Array$from` on the global branch; with `...rest`, mirroring bails
// and only `_globalThis` substitutes.
const userObj = { Array: {} };
const useGlobal = globalThis.flag;
const { Array: { from }, ...rest } = useGlobal ? globalThis : userObj;
typeof from;
