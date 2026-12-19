import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
// The exclusion and the static binding share the loop initializer.
// Keep the binding visible in the loop after destructuring is lowered.
for (const from = _Array$from, {
    Array: _unused,
    ...rest
  } = _globalThis; keepGoing();) use(from, rest);