import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
// Plain `const host = globalThis.window?.self` renders as an unparenthesized ternary guard
// (`null == _globalThis.window ? void 0 : _self`); operator / `extends` parenthesization is
// covered by the sibling `-extended-name` fixture.
const host = null == _globalThis.window ? void 0 : _self;
export { host };