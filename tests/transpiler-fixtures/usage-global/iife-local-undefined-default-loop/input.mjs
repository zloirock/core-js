// A `for-of` loop writing `var undefined` does not prove an absent argument, so the default does not narrow.
export function loop(values) {
  for (var undefined of values) (({ from } = Array) => from([4]))(undefined);
}
