import "core-js/modules/es.math.fround";
// A loop rebinds its variable from a call that reads it, and a call after the loop takes the variable once
// more. That last argument reads the variable from outside the loop, so it is followed to the object the
// loop started from: `usage-global` loads the static method behind it, and `usage-pure`, with no proof of
// the one value the loop gives, leaves the call as it is.
function read({
  v
}) {
  return v;
}
for (let i = 0; i < 2; i++) {
  var {
    val: first
  } = i ? read(first) : {
    val: {
      v: {
        val: {
          v: {
            m: Math
          }
        }
      }
    }
  };
}
use(read(first).m.fround(x));