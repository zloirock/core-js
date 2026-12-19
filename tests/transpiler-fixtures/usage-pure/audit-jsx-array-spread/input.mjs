// JSX element with spread attributes in a sequence prefix is treated as side-effecting and
// preserved ahead of `const from = _Array$from`, while the JSX body still narrows `list.at(0)`.
function App({ items }) {
  const { from } = (<ul {...{ id: 'list' }} />, Array);
  const list = from(items);
  return <ul {...{ id: 'list' }}>{list.at(0)}</ul>;
}
App({ items: [1, 2, 3] });
