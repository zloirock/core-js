import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// Assign the extracted method to the outer object under the outer key.
// Body declarations must stay in their own scope when pure moves the write.
const box = {};
const key = "read";
for (const _ref of [[3]]) {
  box[key] = _atMaybeArray(_ref);
  {
    const box = {};
    const key = "local";
    use(box, key);
  }
}
box.read.call([7], 0);