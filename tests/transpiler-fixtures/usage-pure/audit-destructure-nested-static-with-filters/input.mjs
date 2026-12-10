// Nested static destructure extracts `_Object$defineProperty` into a mirrored literal; the
// subsequent call through the local `defineProperty` binding stays unchanged (direct-call
// argument filters apply to member callees, not extracted local bindings).
const { Object: { defineProperty } } = globalThis;
defineProperty({}, 'x', { value: 42 });
