// Constant `cond = false` folds the pure realm selection and replaces the initializer with the
// synthetic `{ Array: { from: _Array$from } }` literal while preserving `eff()` in the computed key.
const cond = false;
const { Array: { [(eff(), "from")]: from } } = cond ? globalThis : self;
typeof from;
