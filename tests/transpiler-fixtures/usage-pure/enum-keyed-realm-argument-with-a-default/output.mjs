import _Array$from from "@core-js/pure/actual/array/from";
// Resolve the enum key at the call site. The parameter default does
// not provide the static requested from the supplied realm constructor.
enum Keys {
  owner = 'Array'
}
export const f = (({
  from
}: {
  from?: typeof Array.from;
} = {}) => from)({
  from: _Array$from
});