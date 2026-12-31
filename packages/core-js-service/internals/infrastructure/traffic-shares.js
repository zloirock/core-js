import browserslist from 'browserslist';
import { canonicalEngine } from '../domain/target.js';

let byEngine = null;

// Load per-version traffic shares so the planner can aggregate them into compat buckets.
function collectShares() {
  const collected = new Map();

  for (const [target, share] of Object.entries(browserslist.usage.global)) {
    const [name, version] = target.split(' ', 2);
    if (!share || !/^\d/.test(version)) continue;
    const engine = canonicalEngine(name);
    if (engine === null) continue;

    let versions = collected.get(engine);
    if (!versions) collected.set(engine, versions = []);
    // Assign ranges to the bucket containing their oldest version.
    versions.push([version.split('-', 1)[0], share]);
  }

  return collected;
}

export default function trafficShares(engine) {
  byEngine ??= collectShares();
  return byEngine.get(engine) ?? [];
}
