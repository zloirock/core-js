// A `this` bound by a function is the user object, not the realm: a capitalised key off `this`
// (or off a member, arrow, or static method) dispatches generically as a user property rather than
// resolving as a built-in namespace (so `this.Array.from` does not rewrite to `_Array$from`).
export const service = {
  Items: [1, 2],
  Kind: { prototype: [3] },
  Array: { from: 1 },
  newest() { const { Items: { at } } = this; return at; },
  sample() { const { prototype: { includes } } = this.Kind; return includes; },
  latest() {
    const read = () => { const { Items: { entries } } = this; return entries; };
    return read();
  },
  nonRealm() { const { Array: { from } } = this; return from; },
};
export class Store {
  static Entries = [4];
  static first() { const { Entries: { values } } = this; return values; }
}
