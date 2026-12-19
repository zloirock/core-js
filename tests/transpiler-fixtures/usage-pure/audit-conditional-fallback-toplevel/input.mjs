// Top-level destructure with a ConditionalExpression receiver synthesizes `{ from: _Array$from }`
// on the `Array` arm while preserving `_Set` on the alternate arm.
const cond = Math.random() > 0.5;
const { from } = cond ? Array : Set;
export { from };
