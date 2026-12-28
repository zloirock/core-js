import _JSON$parse from "@core-js/pure/actual/json/parse";
// A catch parameter destructures a method whose line is disabled, inside a function that shares
// its declaration with a rewritten static pattern. Nothing is injected for the disabled key, so
// the parameter pattern stays in place: no temporary binding is left behind when the
// declaration is split while that function is still being walked.
export function guard(run) {
  const parse = _JSON$parse;
  const attempt = () => {
    try {
      run();
    } catch ({
      // core-js-disable-next-line
      at
    }) {
      return at;
    }
  };
  return [parse, attempt];
}