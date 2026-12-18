import { totalmem } from 'node:os';
import { createInterface } from 'node:readline';
import { createContainerSampler } from './metrics.mjs';
import { readCpuTopology } from './resources.mjs';

const containerId = process.argv.at(2);
if (containerId) {
  // The service is PID 1 in the shared PID namespace. The probe has its own cgroup.
  const stats = await createContainerSampler(1, containerId);
  for await (const command of createInterface({ input: process.stdin })) {
    if (!['limits', 'sample', 'counters'].includes(command)) throw new Error('Unknown metrics request');
    const result = command === 'limits' ? stats.limits : command === 'sample' ? await stats.sample() : await stats.counters();
    console.log(JSON.stringify(result));
  }
} else {
  console.log(JSON.stringify({ ...await readCpuTopology(), dockerMemoryBytes: totalmem() }));
}
