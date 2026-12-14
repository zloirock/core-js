/* global Deno -- it's Deno */
import './tests.js';
import './compat-data.js';
import './common-runner.js';

const results = globalThis.runTests();
if (Deno.args.includes('json')) {
  console.log(JSON.stringify(results, null, '  '));
} else globalThis.showResults('deno', console.log, results);
