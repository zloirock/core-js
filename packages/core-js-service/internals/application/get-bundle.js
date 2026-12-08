export default function createGetBundle(plannedIds, getRepresentations) {
  return async function getBundle(bundleId) {
    const isPlanned = plannedIds.has(bundleId);
    const representations = await getRepresentations(bundleId, isPlanned);
    if (representations !== null) return { state: 'ready', representations };
    return { state: isPlanned ? 'cold' : 'unknown' };
  };
}
