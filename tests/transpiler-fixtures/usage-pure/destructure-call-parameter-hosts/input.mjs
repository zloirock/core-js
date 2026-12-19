// A call argument or parameter default yields the container the pattern reads in its
// own slot. Beside a single passthrough sibling the call is invoked once directly on
// that sibling (`z: built().z`) without an extra temporary.
const built = () => ({ a: Math, z: 1 });
function readArgument({ a: { cosh: viaArgument } }) { return viaArgument(1); }
export const fromArgument = readArgument(built());
const builtPair = () => [Math];
function readArrayArgument([{ tanh: viaArrayArgument }]) { return viaArrayArgument(1); }
export const fromArrayArgument = readArrayArgument(builtPair());
function readCallDefault({ a: { acosh: viaCallDefault } } = built()) { return viaCallDefault(1); }
export const fromCallDefault = readCallDefault();
for (const { a: { asinh: viaHeadMemo }, z: besideHead } of [built()]) use(viaHeadMemo(1), besideHead);
function readDefaultMemo({ a: { atanh: viaDefaultMemo }, z: besideDefault } = built()) { return [viaDefaultMemo(0), besideDefault]; }
export const fromDefaultMemo = readDefaultMemo();
function readArgumentMemo({ a: { clz32: viaArgumentMemo }, z: besideArgument }) { return [viaArgumentMemo(1), besideArgument]; }
export const fromArgumentMemo = readArgumentMemo(built());
