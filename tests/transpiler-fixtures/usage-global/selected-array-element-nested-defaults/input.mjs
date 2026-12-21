// Both defaults belong to the selected array element. Read the computed key once,
// then supply at and finish the outer pattern on the same element.
const [{ a: { b: { [(effect(), "c")]: value, at } = {} } = {}, d }] = [flag ? row : other];
use(value, at, d);
