// Const-bound arrow callee: `inlineCallReturnExpression` follows `fn`'s initializer and infers
// an Array return type, narrowing `fn().at(0)` to `_atMaybeArray`.
const fn = () => [1, 2, 3];
fn().at(0);
