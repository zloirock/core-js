// Parenthesized optional member access invoked by a non-optional call `(arr?.includes)(1)`:
// parentheses seal the optional chain ahead of `.call(arr, 1)`.
(arr?.includes)(1);
