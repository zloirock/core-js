import { availableParallelism } from 'node:os';

// Leave CPU capacity for parallel work inside Rolldown and SWC.
export function concurrencyFor(cores) {
  return Math.max(1, cores >> 1);
}

export const CONCURRENCY = concurrencyFor(availableParallelism());

export default function createWarm(plan, { bundles, build, warn, concurrency = CONCURRENCY }) {
  // Concurrent builds of identical inputs can safely publish the same bundle ID.
  async function ensureBuilt({ bundleId, modules, targets }) {
    if (await bundles.has(bundleId)) return false;

    await bundles.put(bundleId, { modules, script: await build({ modules, targets }) });

    return true;
  }

  return {
    async baseline() {
      return ensureBuilt(plan.baseline);
    },

    async buckets(signal) {
      const queue = plan.buckets
        .filter(bucket => bucket.bundleId !== plan.baseline.bundleId)
        .sort((a, b) => b.share - a.share);
      const built = [];
      const failed = [];
      // Advance the shared cursor before awaiting a build so each worker claims a unique bucket.
      let next = 0;

      async function worker() {
        while (next < queue.length && !signal?.aborted) {
          const bucket = queue[next++];

          try {
            if (await ensureBuilt(bucket)) built.push(bucket.bundleId);
          } catch (error) {
            failed.push(bucket.bundleId);
            warn(`warm:failed:${ bucket.bundleId }`, `the bundle for ${
              JSON.stringify(bucket.targets) } could not be built (${ error.message })`);
          }
        }
      }

      await Promise.all(Array.from({ length: concurrency }, worker));

      return { built, failed };
    },
  };
}
