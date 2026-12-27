import _Array$from from "@core-js/pure/actual/array/from";
// A nested slot cannot select by the identity of the argument. Only an ancestor from another
// module opens the caller list, so the nested default and the visible argument are both
// mirrored with the `Array.from` helper. Known limit: a replacement of `list` the ancestor
// installs gets the mirror in place of `Array`, and a call from the ancestor with
// `{ source: Array }` needs a native `Array.from`.
import Base from './base.mjs';
class C extends Base {
  static list({
    source: {
      from
    } = {
      from: _Array$from
    }
  }) {
    return from([1]);
  }
}
new C();
export const lists = [C.list({
  source: {
    from: _Array$from
  }
}), C.list({})];