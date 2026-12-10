// A folded read-only `slice` key does not reposition `[Object, Map]`: slot 0 stays `Object`
// (`es.object.group-by` only, without `es.map.group-by`).
const foldedReadOnlyKeyStillResolves = (function () {
  const foldedBox = [Object, Map];
  // eslint-disable-next-line no-useless-concat -- the folded spelling is the shape under test
  foldedBox['sli' + 'ce'](0);
  const { 0: { groupBy } } = foldedBox;
  return groupBy;
})();
export { foldedReadOnlyKeyStillResolves };
