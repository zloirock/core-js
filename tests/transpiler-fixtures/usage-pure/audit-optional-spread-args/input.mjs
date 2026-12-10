// Optional call with spread arguments `arr?.includes(...args)`: pure mode guards `arr` and
// forwards `...args` to `(_includes(arr) || 0).call(arr, ...args)`.
arr?.includes(...args);
