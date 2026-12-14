const { stdout } = await $`workerd --version`.quiet();
const match = /^workerd (?<date>\d{4}-\d{2}-\d{2})\b/m.exec(stdout);
if (!match) throw new Error('Missing compatibility date in workerd --version');

const entry = argv._.includes('json') ? 'json' : 'default';
await $({ stdio: 'inherit' })`workerd test --compat-date ${ match.groups.date } tests/compat/cloudflare.capnp config:compat:${ entry }`;
