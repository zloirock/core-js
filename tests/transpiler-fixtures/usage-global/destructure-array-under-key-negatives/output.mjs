import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.unshift";
import "core-js/modules/es.math.clz32";
import "core-js/modules/es.math.fround";
import "core-js/modules/es.math.log1p";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The non-iterable object under k cannot supply an array element. Shifted, truncated and overwritten arrays
// keep the Math static dependencies of the destructured slots in usage-global.
const keyedObject = {
  k: {
    0: Math
  }
};
const {
  k: [{
    expm1: notIterable
  }]
} = keyedObject;
use(notIterable);
const shifted = {
  k: [Math]
};
shifted.k.unshift(other);
const {
  k: [{
    log1p: afterShift
  }]
} = shifted;
use(afterShift);
const truncated = [Math];
truncated.length = 0;
const [{
  fround: afterTruncate
}] = truncated;
use(afterTruncate);
const written = {
  k: [Math]
};
written.k[0] = other;
const {
  k: [{
    clz32: afterWrite
  }]
} = written;
use(afterWrite);