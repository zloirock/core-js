// Instance-method destructure in a function parameter with a default (`function fn({ includes }
// = X)`): rewrites to `function fn(_ref = X) { let includes = _includes(_ref); }` so both the
// default and any passed argument route through the generic `_includes` helper.
function fn({ includes } = X) {
  return includes;
}
fn;
