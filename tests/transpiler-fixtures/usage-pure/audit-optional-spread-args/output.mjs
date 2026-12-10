import _includes from "@core-js/pure/actual/instance/includes";
// Optional call with spread arguments `arr?.includes(...args)`: pure mode guards `arr` and
// forwards `...args` to `(_includes(arr) || 0).call(arr, ...args)`.
arr == null ? void 0 : (_includes(arr) || 0).call(arr, ...args);