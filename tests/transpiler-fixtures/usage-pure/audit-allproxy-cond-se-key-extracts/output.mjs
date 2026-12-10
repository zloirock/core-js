import _Array$from from "@core-js/pure/actual/array/from";
// Constant `cond = false` folds the pure realm selection and replaces the initializer with the
// synthetic `{ Array: { from: _Array$from } }` literal while preserving `eff()` in the computed key.
const cond = false;
const {
  Array: {
    [(eff(), "from")]: from
  }
} = {
  Array: {
    from: _Array$from
  }
};
typeof from;