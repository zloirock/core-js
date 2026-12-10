import _includes from "@core-js/pure/actual/instance/includes";
// Parenthesized optional member access invoked by a non-optional call `(arr?.includes)(1)`:
// parentheses seal the optional chain ahead of `.call(arr, 1)`.
(arr == null ? void 0 : _includes(arr)).call(arr, 1);