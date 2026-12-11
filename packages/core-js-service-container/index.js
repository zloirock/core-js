#!/usr/bin/env node
import startContainer from './start-container.js';

if (import.meta.main) {
  try {
    await startContainer();
  } catch (error) {
    process.stderr.write(`service container listener_failed: ${ error }\n`);
    process.exitCode = 1;
  }
}
