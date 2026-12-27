// The build must complete: a `const` starts with a static pattern that pure rewrites and goes on to
// declare functions. `read` keeps its single caller, which passes `false`: the conditional stays in the
// output, but only its array branch counts and `at` takes the array helper.
const { parse } = JSON,
  keep = (key, value) => value,
  read = (text, reviver) => {
    (reviver || keep).call({}, '', parse(text));
    return (reviver ? 'ab' : [1]).at(0);
  };
read('[]', false);
