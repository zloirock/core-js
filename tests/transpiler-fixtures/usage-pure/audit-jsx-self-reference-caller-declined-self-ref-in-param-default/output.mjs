// A JSX self-reference in a parameter default declines caller-census rewriting for `Object` with rest.
export const selfRefInParamDefault = function P({
  keys,
  ...rest
} = Object, cb = () => <P x={1} />) {
  return [keys, rest, cb];
}();