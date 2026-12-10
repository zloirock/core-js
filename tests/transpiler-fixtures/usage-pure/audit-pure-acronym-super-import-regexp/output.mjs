import _RegExp$escape from "@core-js/pure/actual/regexp/escape";
// Static-entry reverse-mapping lock for acronym owner `regexp` -> `RegExp`: although
// `@core-js/pure/actual/regexp` exports a non-constructible namespace object at runtime, static
// analysis still resolves `super.escape` through the compat-data acronym lookup to `_RegExp$escape`.
import MyRegExp from '@core-js/pure/actual/regexp';
class StringEscaper extends MyRegExp {
  static safe(input) {
    return _RegExp$escape(input);
  }
}