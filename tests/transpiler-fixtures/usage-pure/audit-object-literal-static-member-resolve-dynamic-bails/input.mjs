// An unknown computed key `[o.k]` can replace a literal slot `P`, so static extraction guards
// with a runtime identity check (`_ref === _Iterator ? _Iterator$from : _ref === Array ? _Array$from : _ref.from`).
export function dynamicBails(o) {
  const ns = { P: Array, [o.k]: Iterator };
  const { P: { from } } = ns;
  return from([1, 2]);
}
