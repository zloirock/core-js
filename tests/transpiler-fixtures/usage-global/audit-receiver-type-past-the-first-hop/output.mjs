import "core-js/modules/es.array.find";
import "core-js/modules/es.string.at";
// Receiver type survives past the first property hop: distinct multi-family methods pin
// two-hop string (`.at`), two-hop array (`.find`), and own property suppression (`.includes`).
const depth = {
  one: {
    two: 'abc'
  },
  arr: {
    two: [1, 2]
  },
  own: {
    two: {
      includes: 1
    }
  }
};
export const s = depth.one.two.at(0);
export const a = depth.arr.two.find(Boolean);
export const p = depth.own.two.includes;