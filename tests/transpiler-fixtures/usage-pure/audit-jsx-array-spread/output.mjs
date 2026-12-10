import _Array$from from "@core-js/pure/actual/array/from";
import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// JSX element with spread attributes in a sequence prefix is treated as side-effecting and
// preserved ahead of `const from = _Array$from`, while the JSX body still narrows `list.at(0)`.
function App({
  items
}) {
  <ul {...{
    id: 'list'
  }} />;
  const from = _Array$from;
  const list = from(items);
  return <ul {...{
    id: 'list'
  }}>{_atMaybeArray(list).call(list, 0)}</ul>;
}
App({
  items: [1, 2, 3]
});