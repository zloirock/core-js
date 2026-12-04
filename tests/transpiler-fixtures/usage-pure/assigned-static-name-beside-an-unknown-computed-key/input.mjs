// The known name is read from the pure Array.from binding. The computed sibling still reads Array through the
// residual assignment.
let name, zk;
({ from: { name } = {}, [k]: zk } = Array);
