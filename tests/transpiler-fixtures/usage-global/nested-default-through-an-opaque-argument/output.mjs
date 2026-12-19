import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// The default belongs to the inner slot. Both branches supply the receiver
// for the instance method when the source is opaque.
export function read(source) {
  let at;
  ({
    user: {
      data: {
        at
      } = load()
    }
  } = source);
  return at;
}