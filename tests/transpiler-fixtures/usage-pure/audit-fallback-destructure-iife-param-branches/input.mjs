// IIFE-param default holding a conditional receiver `({ from } = cond ? Array : Iterator)`:
// both branches contribute their own static polyfill (`_Array$from` and `_Iterator$from`) in
// mirrored object literals.
const result = (({ from } = cond ? Array : Iterator) => from([1, 2]))();
result;
