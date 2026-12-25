import "core-js/modules/es.math.fround";
// Two loops rebind a variable each from a call that reads it, and each starts from a member of an object of
// its own. `inner.k` and `outer.p` are two reads the source spells out, so the walk that followed one has
// still to follow the other: `usage-global` loads the static method behind both, and `usage-pure`, with no
// proof of the one value the loops give, leaves the call as it is.
function read({
  v
}) {
  return v;
}
const inner = {
  k: {
    val: {
      m: Math
    }
  }
};
for (let i = 0; i < 2; i++) {
  var {
    val: first
  } = i ? read(first) : {
    val: {
      v: inner.k
    }
  };
}
const outer = {
  p: {
    val: first
  }
};
for (let i = 0; i < 2; i++) {
  var {
    val: second
  } = i ? read(second) : {
    val: {
      v: outer.p
    }
  };
}
use(second.m.fround(x));