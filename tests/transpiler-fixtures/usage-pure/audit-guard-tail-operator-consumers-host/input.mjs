// Plain `const host = globalThis.window?.self` renders as an unparenthesized ternary guard
// (`null == _globalThis.window ? void 0 : _self`); operator / `extends` parenthesization is
// covered by the sibling `-extended-name` fixture.
const host = globalThis.window?.self;
export { host };
