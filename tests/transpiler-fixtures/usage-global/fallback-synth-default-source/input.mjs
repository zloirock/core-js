// Only undefined selects the parameter default (`Object.groupBy`); the supplied constructor (`Map.groupBy`) keeps its own arm.
export function read(pick) {
  return (({ groupBy, missing = 9 } = Object) => [groupBy([7], x => x), missing])(pick ? void 0 : globalThis.Map);
}
