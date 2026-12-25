import { availableParallelism } from 'node:os';

// Leave CPU capacity for parallel work inside Rolldown and SWC.
export function concurrencyFor(cores) {
  return Math.max(1, cores >> 1);
}

export const CONCURRENCY = concurrencyFor(availableParallelism());

export default function createWarm(plan, { bundles, build, warn, concurrency = CONCURRENCY, maxParallelBuilds = concurrency }) {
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

      await Promise.all(Array.from({ length: Math.min(concurrency, maxParallelBuilds, queue.length) }, worker));

      return { built, failed };
    },
  };
}
