import _globalThis from "@core-js/pure/actual/global-this";
// Unknown runtime condition (`globalThis.flag`) with an outer `...rest`: without `...rest`,
// `Array.from` would mirror `_Array$from` on the global branch; with `...rest`, mirroring bails
// and only `_globalThis` substitutes.
const userObj = {
  Array: {}
};
const useGlobal = _globalThis.flag;
const {
  Array: {
    from
  },
  ...rest
} = useGlobal ? _globalThis : userObj;
typeof from;