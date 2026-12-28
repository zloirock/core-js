// A tag can be a function whose receiver, a named object, is bound where the template stands.
// The template is an ordinary call of that function: its result and the methods read off it get
// their polyfills, a built-in static bound the same way included.
function css(parts) {
  this.style = parts[0];
  return parts;
}
const box = {};
const list = Array;
use(css.bind(box)`red`.at(0));
use(box.style.includes('r'));
use(Array.from.bind(list)`ab`.findLast(it => it));
