import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
function getData(x) {
  if (x) return [1, 2, 3];
  return 'hello';
}
getData(flag).at(-1);