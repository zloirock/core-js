import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.string.repeat";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.number.to-fixed";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The leading spread makes the selected array slot uncertain, so the at call needs both array and string
// support.
// The separate number literal independently requires Number.prototype.toFixed.
declare const spread: number[];
const {
  a: [, b]
} = {
  a: [...spread, 'x']
};
const c = 42;
// @ts-expect-error the member read is the probe, and the right answer is a type without it
b.at(-1);
c.toFixed(2);