import _Array$from from "@core-js/pure/actual/array/from";
// If the catch object's inner property is absent, its default supplies Array.from to the nested pattern.
export const c4 = (() => {
  try {
    throw {};
  } catch ({
    inner: {
      from
    } = {
      from: _Array$from
    }
  }) {
    return typeof from;
  }
})();
export const r = [c4];