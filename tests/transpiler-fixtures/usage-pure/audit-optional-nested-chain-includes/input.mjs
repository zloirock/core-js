// Single optional chain with two optional hops (`a?.b?.includes(1)`): guards `a?.b` in `_ref`
// and dispatches `_includes(_ref).call(_ref, 1)`.
a?.b?.includes(1);
