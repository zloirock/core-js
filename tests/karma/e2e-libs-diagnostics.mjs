// Expected IE11 errors, matched by cell and message. A different assertion, another browser, a
// listed cell passing on IE11, or a label absent from an unfiltered manifest fails the run.
const iterableHelp = '\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.';
const spread = `Invalid attempt to spread non-iterable instance.${ iterableHelp }`;
const iterate = `Invalid attempt to iterate non-iterable instance.${ iterableHelp }`;
const weakSet = /^'WeakSet' is undefined(?: \(.+:\d+\))?$/u;

const IE11_ERRORS = new Map([
  ['three/unplugin/usage-pure/pre', spread],
  ['htmlparser2/unplugin/usage-pure/pre', iterate],
  ['ml-matrix/unplugin/usage-pure/pre', weakSet],
  ['d3-scale/unplugin/usage-pure/pre', iterate],
  ['graphql/unplugin/usage-pure/pre', iterate],
  ['kysely/unplugin/usage-pure/pre', weakSet],
  ['ical/unplugin/usage-pure/pre', spread],
  ['minimatch/unplugin/usage-pure/pre', weakSet],
]);

const IE11_BROWSER = /^IE 11\.0 \(/u;

export function hasExpectedFailure({ browser, label }) {
  return IE11_BROWSER.test(browser) && IE11_ERRORS.has(label);
}

export function unknownExpectedFailures(labels) {
  const known = new Set(labels);
  return IE11_ERRORS.keys().filter(label => !known.has(label)).toArray();
}

export function isExpectedFailure({ browser, label, log }) {
  if (!hasExpectedFailure({ browser, label }) || log?.length !== 1) return false;
  const prefix = `${ label }: run() threw - `;
  // The adapter appends the failed assert.ok() details after the entire message, including newlines.
  const [assertion] = log;
  const end = assertion.lastIndexOf('\nExpected: true\nActual: false\n');
  if (end === -1 || !assertion.startsWith(prefix)) return false;
  const reason = assertion.slice(prefix.length, end);
  const expected = IE11_ERRORS.get(label);
  return typeof expected === 'string' ? reason === expected : expected.test(reason);
}
