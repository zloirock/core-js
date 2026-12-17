// An assignment to a member still needs the method from the
// returned string, with the getter prefix evaluated once.
const box = { get hit() { effect(); } };
({ slot: { [Symbol.iterator]: out.it } } = { get slot() { box.hit; return 'abc'; } });
