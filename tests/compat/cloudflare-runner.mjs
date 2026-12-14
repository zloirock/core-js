import './tests.js';
import './compat-data.js';
import './common-runner.js';

const { tests, results, data, showResults } = globalThis;
const names = Object.keys(tests);
if (!names.length || names.length !== Object.keys(results).length
  || names.some(name => typeof results[name] !== 'boolean' || !Object.hasOwn(data, name))) {
  throw new Error('Incomplete Cloudflare Workers compat results');
}

export default {
  test() {
    showResults('cloudflare', console.log);
  },
};

export const json = {
  test() {
    console.log(JSON.stringify(results, null, '  '));
  },
};
