import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// `ReadonlyArray<number>` is a closed array annotation, not an open utility type: even inside
// `if (typeof input === "string")`, `input.at(0)` keeps `_atMaybeArray` rather than narrowing
// to `_atMaybeString`.
function probe(input: ReadonlyArray<number>) {
  // @ts-expect-error the member read is the probe, and the right answer is a type without it
  if (typeof input === "string") return _atMaybeArray(input).call(input, 0);
  return null;
}

// @ts-expect-error the call supplies nothing, so only the annotation types the parameter
probe();