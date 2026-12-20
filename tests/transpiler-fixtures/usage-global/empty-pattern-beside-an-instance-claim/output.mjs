import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// The empty pattern still reads and coerces the neighbouring property.
// Keep it after extracting the instance read.
const {
  at,
  missing: {}
} = getObj();
use(at);