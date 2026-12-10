import _includes from "@core-js/pure/actual/instance/includes";
// Destructure with a default value inside an arrow function body hoists its temporary ref binding
// to the arrow's local scope rather than module scope.
const f = () => {
  var _ref;
  const includes = (_ref = _includes(getArr())) === void 0 ? fallback : _ref;
  return includes;
};