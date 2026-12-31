#!/usr/bin/env node
import startContainer, { loadConfig } from './start-container.js';

// eslint-disable-next-line node/no-unsupported-features/node-builtins -- Available since Node 22.18, including symlinked entry points.
if (import.meta.main) {
  // A closed logging pipe must not stop the server.
  process.stderr.on('error', () => { /* Logging is best effort. */ });
  let stage = 'config_invalid';
  try {
    const config = await loadConfig();
    stage = 'listener_failed';
    await startContainer(config);
  } catch (error) {
    process.stderr.write(`service container ${ stage }: ${ error }\n`);
    process.exitCode = 1;
  }
}
