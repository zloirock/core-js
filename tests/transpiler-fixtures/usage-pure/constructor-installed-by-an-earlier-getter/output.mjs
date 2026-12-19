import _Array$from from "@core-js/pure/actual/array/from";
// An earlier getter supplies the constructor before its default is considered.
const custom = {
  from: () => 42
};
const {
  title,
  List = Array
} = {
  get title() {
    this.List = custom;
    return 'tags';
  }
};
use((List === Array ? _Array$from : List.from.bind(List))('ab'), title);