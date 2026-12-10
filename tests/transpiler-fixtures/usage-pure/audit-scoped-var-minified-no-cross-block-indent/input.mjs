// Single-line function body followed by an indented sibling: places `var _ref;` inside `probe`'s
// own block without crossing into `nextLine`.
function probe(arr){ return new (arr.flat?.().at)(0); }
  function nextLine(){}
export { probe, nextLine };
