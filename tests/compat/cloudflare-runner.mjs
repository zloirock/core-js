import './tests.js';
import './compat-data.js';
import './common-runner.js';

const { tests, data, runTests, showResults } = globalThis;
const results = runTests();
const names = Object.keys(tests);
if (!names.length || names.length !== Object.keys(results).length
  || names.some(name => typeof results[name] !== 'boolean' || !Object.hasOwn(data, name))) {
  throw new Error('Incomplete Cloudflare Workers compat results');
}

export default {
  test() {
    showResults('cloudflare', console.log, results);
  },
};

export const json = {
  test() {
    console.log(JSON.stringify(results, null, '  '));
  },
};
