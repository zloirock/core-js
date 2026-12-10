import _includes from "@core-js/pure/actual/instance/includes";
// Optional member plus optional call (`arr?.includes?.(1)`): lowers to a null check on `arr`
// paired with an optional `.call` on `_includes(arr)`.
arr == null ? void 0 : _includes(arr)?.call(arr, 1);