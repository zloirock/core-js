import _Math$acosh from "@core-js/pure/actual/math/acosh";
import _Math$asinh from "@core-js/pure/actual/math/asinh";
import _Math$atanh from "@core-js/pure/actual/math/atanh";
import _Math$clz32 from "@core-js/pure/actual/math/clz32";
import _Math$cosh from "@core-js/pure/actual/math/cosh";
import _Math$tanh from "@core-js/pure/actual/math/tanh";
// A call argument or parameter default yields the container the pattern reads in its
// own slot. Beside a single passthrough sibling the call is invoked once directly on
// that sibling (`z: built().z`) without an extra temporary.
const built = () => ({
  a: Math,
  z: 1
});
function readArgument({
  a: {
    cosh: viaArgument
  }
}) {
  return viaArgument(1);
}
export const fromArgument = readArgument((built(), {
  a: {
    cosh: _Math$cosh
  }
}));
const builtPair = () => [Math];
function readArrayArgument([{
  tanh: viaArrayArgument
}]) {
  return viaArrayArgument(1);
}
export const fromArrayArgument = readArrayArgument((builtPair(), [{
  tanh: _Math$tanh
}]));
function readCallDefault({
  a: {
    acosh: viaCallDefault
  }
} = (built(), {
  a: {
    acosh: _Math$acosh
  }
})) {
  return viaCallDefault(1);
}
export const fromCallDefault = readCallDefault();
for (const {
  a: {
    asinh: viaHeadMemo
  },
  z: besideHead
} of [{
  a: {
    asinh: _Math$asinh
  },
  z: built().z
}]) use(viaHeadMemo(1), besideHead);
function readDefaultMemo({
  a: {
    atanh: viaDefaultMemo
  },
  z: besideDefault
} = {
  a: {
    atanh: _Math$atanh
  },
  z: built().z
}) {
  return [viaDefaultMemo(0), besideDefault];
}
export const fromDefaultMemo = readDefaultMemo();
function readArgumentMemo({
  a: {
    clz32: viaArgumentMemo
  },
  z: besideArgument
}) {
  return [viaArgumentMemo(1), besideArgument];
}
export const fromArgumentMemo = readArgumentMemo({
  a: {
    clz32: _Math$clz32
  },
  z: built().z
});