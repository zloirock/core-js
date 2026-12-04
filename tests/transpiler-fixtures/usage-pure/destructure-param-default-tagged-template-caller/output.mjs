import _Array$of from "@core-js/pure/actual/array/of";
// A tag receives a template strings array, so its parameter default never runs. The ordinary call without an
// argument takes its Array.of default.
const tagged = function tag({
  from,
  ...rest
} = Array) {
  return [from, rest];
}`x`;
const anonymous = function ({
  from,
  ...rest
} = Array) {
  return [from, rest];
}`y`;
const invoked = function keep({
  of: _unused,
  ...others
} = Array) {
  let of = _Array$of;
  return [of, others];
}();
export default [anonymous, invoked, tagged];