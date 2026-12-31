import { getEnvironmentData, isMainThread, parentPort, setEnvironmentData } from 'node:worker_threads';

const key = 'release-42-plan';
const waiting = 0;
const planning = 1;
const resumed = 2;
if (isMainThread) {
  const gate = new Int32Array(new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT));
  setEnvironmentData(key, gate);
  process.once('worker', async () => {
    await Atomics.waitAsync(gate, 0, waiting).value;
    process.send('planning');
  });
  process.once('message', () => {
    Atomics.store(gate, 0, resumed);
    Atomics.notify(gate, 0);
  });
  // Shutdown can terminate the worker without sending a resume message.
  process.channel.unref();
} else {
  const gate = getEnvironmentData(key);
  parentPort.on('message', config => {
    if (!config.scope?.includes('es.array.to-reversed')) return;
    Atomics.store(gate, 0, planning);
    Atomics.notify(gate, 0);
    Atomics.wait(gate, 0, planning);
  });
}
