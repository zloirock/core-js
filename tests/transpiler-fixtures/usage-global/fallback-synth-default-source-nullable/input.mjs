// Supplying `null` does not activate the `Object` parameter default:
// only `es.map.group-by` from the non-null arm is injected, not `es.object.group-by`.
export function nullable(pick) {
  return (({ groupBy } = Object) => groupBy([8], x => x))(pick ? null : globalThis.Map);
}
