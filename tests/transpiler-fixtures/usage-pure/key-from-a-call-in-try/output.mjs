// The key extracted in try stays dynamic even without the assignment
// of 'of' to name. Pure mode currently misses both Array.from and
// Array.of, so either branch throws a TypeError on IE 11.
export function read(flag) {
  let name = 'from';
  function keys() {
    return {
      method: name
    };
  }
  if (flag) name = 'of';
  let key;
  try {
    ({
      method: key
    } = keys());
  } finally {}
  return Array[key]([1]);
}