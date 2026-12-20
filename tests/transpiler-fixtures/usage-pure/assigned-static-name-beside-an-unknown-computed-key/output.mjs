import _Array$from from "@core-js/pure/actual/array/from";
import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
// The known name is read from the pure Array.from binding. The computed sibling still reads Array through the
// residual assignment.
let name, zk;
name = _nameMaybeFunction(_Array$from);
({
  [k]: zk
} = Array);