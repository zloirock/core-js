import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The later getter wins and reads its original receiver. Extract the
// iterator from the returned string, not the initial array.
const key = 'profile';
let it;
({
  profile: {
    [Symbol.iterator]: it
  }
} = {
  profile: [1],
  items: 'abc',
  get [key]() {
    return this.items;
  }
});
use(it);