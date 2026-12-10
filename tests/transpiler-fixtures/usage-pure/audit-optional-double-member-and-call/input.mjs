// Optional member plus optional call (`arr?.includes?.(1)`): lowers to a null check on `arr`
// paired with an optional `.call` on `_includes(arr)`.
arr?.includes?.(1);
