import _Array$from from "@core-js/pure/actual/array/from";
// Nested proxy destructuring assignment in an unbraced `else` branch stays a single assignment
// expression over a synthetic mirror object.
let from;
if (cond) skip();else ({
  Array: {
    from
  }
} = {
  Array: {
    from: _Array$from
  }
});
console.log(from);