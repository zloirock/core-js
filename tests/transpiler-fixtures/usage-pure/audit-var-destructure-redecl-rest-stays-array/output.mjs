import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// A `var` initialized to a string and redeclared via a rest destructure (`var [...r] = ['s', 't']`)
// binds the rest slice as an Array, so `r.at(0)` narrows to `_atMaybeArray` instead of `_atMaybeString`.
var r = 'before';
{
  var [...r] = ['s', 't'];
}
_atMaybeArray(r).call(r, 0);