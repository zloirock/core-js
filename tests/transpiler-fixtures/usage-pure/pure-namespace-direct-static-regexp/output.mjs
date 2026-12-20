import _RegExp$escape from "@core-js/pure/actual/regexp/escape";
// Reverse-mapping the statics-only `regexp` pure namespace entry must preserve the
// `RegExp` acronym (not `Regexp`) so `MyRegExp.escape` resolves to `regexp/escape`.
// `@core-js/pure/actual/regexp` exports a plain namespace object, not a constructor.
import MyRegExp from '@core-js/pure/actual/regexp';
export function safe(input) {
  return _RegExp$escape(input);
}