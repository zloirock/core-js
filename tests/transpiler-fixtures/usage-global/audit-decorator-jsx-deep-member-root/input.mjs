// 3-deep JSXMemberExpression chain inside a decorator resolves its root `URL` (distinct from
// decorator syntax's `Map`), and depth-2 `<Set.X />` resolves `Set`.
@(<URL.Foo.Bar />)
class WithURLRoot {}
@(<Set.X />)
class WithSetRoot {}
