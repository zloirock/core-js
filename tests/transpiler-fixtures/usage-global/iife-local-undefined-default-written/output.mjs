// A local `var undefined` reassigned from a parameter does not prove an absent argument.
export function written(value) {
  {
    var undefined;
  }
  undefined = value;
  return (({
    from
  } = Array) => from([4]))(undefined);
}