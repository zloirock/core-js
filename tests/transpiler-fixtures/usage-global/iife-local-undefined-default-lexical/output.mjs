import "core-js/modules/es.function.name";
// A lexical `let undefined` in TDZ does not prove an absent argument, so the IIFE default does not narrow.
export function lexical() {
  try {
    (({
      from
    } = Array) => from([4]))(undefined);
    let undefined;
  } catch (error) {
    return error.name;
  }
}