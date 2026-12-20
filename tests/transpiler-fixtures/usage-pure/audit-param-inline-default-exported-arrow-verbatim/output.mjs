// Exported arrows keep their destructuring parameters verbatim with zero imports (external
// callers are invisible); the non-exported arrow twin also preserves user inline defaults (`from = []`).
const cond = true;
const f = ({
  from = cond ? [] : null,
  ...rest
} = Array) => [from, rest];
const g = ({
  of = cond ? [1] : [2],
  ...rest
} = Array) => [of, rest];
export { f, g };