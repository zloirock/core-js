import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// Non-exported class public field initializers (`x = []`, `s = ''`) narrow `this.x.at(0)` to
// `es.array.at` and `this.s.includes('a')` to `es.string.includes` with no generic over-injection.
class C {
  x = [];
  s = '';
  first() {
    return this.x.at(0);
  }
  has() {
    return this.s.includes('a');
  }
}
new C();