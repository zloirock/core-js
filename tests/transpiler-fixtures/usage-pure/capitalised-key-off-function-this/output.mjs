import _at from "@core-js/pure/actual/instance/at";
import _entries from "@core-js/pure/actual/instance/entries";
import _includes from "@core-js/pure/actual/instance/includes";
import _values from "@core-js/pure/actual/instance/values";
// A `this` bound by a function is the user object, not the realm: a capitalised key off `this`
// (or off a member, arrow, or static method) dispatches generically as a user property rather than
// resolving as a built-in namespace (so `this.Array.from` does not rewrite to `_Array$from`).
export const service = {
  Items: [1, 2],
  Kind: {
    prototype: [3]
  },
  Array: {
    from: 1
  },
  newest() {
    const at = _at(this.Items);
    return at;
  },
  sample() {
    const includes = _includes(this.Kind.prototype);
    return includes;
  },
  latest() {
    const read = () => {
      const entries = _entries(this.Items);
      return entries;
    };
    return read();
  },
  nonRealm() {
    const {
      Array: {
        from
      }
    } = this;
    return from;
  }
};
export class Store {
  static Entries = [4];
  static first() {
    const values = _values(this.Entries);
    return values;
  }
}