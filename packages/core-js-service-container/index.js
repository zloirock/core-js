#!/usr/bin/env node
import startContainer from './start-container.js';

// eslint-disable-next-line node/no-unsupported-features/node-builtins -- Available since Node 22.18, including symlinked entry points.
if (import.meta.main) {
  // A closed logging pipe must not stop the server.
  process.stderr.on('error', () => { /* Logging is best effort. */ });
  try {
    await startContainer();
  } catch (error) {
    process.stderr.write(`service container listener_failed: ${ error }\n`);
    process.exitCode = 1;
  }
}
