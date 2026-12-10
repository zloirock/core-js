// In a script source, a literal array receiver narrows `.at(...)` to `array` and the element type
// carries `.includes(...)` to `string` alongside a nav-probe index expression.
globalThis.scriptBox = { list: ['ab', 'cd'], n: 7 };
var typedNarrowing = ['ab', 'cd'].at(globalThis.window?.self.scriptBox.list ? 0 : 1) != null
  && ['ab', 'cd'].at(0).includes('a');
module.exports.typedNarrowing = typedNarrowing;
