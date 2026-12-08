import { agents } from 'caniuse-lite';
import { canonicalEngine } from '../domain/target.js';

let byEngine = null;

// Load per-version traffic shares so the planner can aggregate them into compat buckets.
function collectShares() {
  const collected = new Map();

  for (const [name, agent] of Object.entries(agents)) {
    const engine = canonicalEngine(name);
    if (engine === null || !agent?.usage_global) continue;

    let versions = collected.get(engine);
    if (!versions) collected.set(engine, versions = []);

    for (const [version, share] of Object.entries(agent.usage_global)) {
      if (!share) continue;
      // Use the lower bound so visitors below a threshold stay in the preceding bucket.
      const [lower] = String(version).split('-', 1);
      if (/^\d/.test(lower)) versions.push([lower, share]);
    }
  }

  return collected;
}

export default function trafficShares(engine) {
  byEngine ??= collectShares();
  return byEngine.get(engine) ?? [];
}
