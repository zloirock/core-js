import _URL$canParse from "@core-js/pure/actual/url/can-parse";
// `import URL from "@core-js/pure/actual/url/constructor"` (constructor-only entry): the
// entry-hint index maps kebab head `url` back to acronym `URL`, so `super.canParse` resolves
// to `_URL$canParse`.
import URL from "@core-js/pure/actual/url/constructor";
class MyURL extends URL {
  static check(input) {
    return _URL$canParse(input);
  }
}
export const ok = MyURL.check("https://example.com/");