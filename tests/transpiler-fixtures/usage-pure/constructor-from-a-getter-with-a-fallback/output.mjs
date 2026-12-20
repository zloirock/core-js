import _Array$from from "@core-js/pure/actual/array/from";
// The getter runs on its owner. Either the built-in or a supplied method can win.
export function read(impl) {
  const config = {
    impl,
    get List() {
      return this.impl || Array;
    }
  };
  const {
    List
  } = config;
  return (List === Array ? _Array$from : List.from.bind(List))('ab');
}