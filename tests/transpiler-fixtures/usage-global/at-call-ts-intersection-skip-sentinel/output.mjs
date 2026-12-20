import "core-js/modules/es.string.at";
// Intersection `string & {}` narrows `x.at(0)` strictly to `es.string.at` without a string initializer.
type Str = string & {};
declare const x: Str;
x.at(0);